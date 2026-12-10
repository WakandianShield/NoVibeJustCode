import { subscriptionsRepo as repo } from "./repository.mjs";
import { config } from "../../config/index.js";
import { assert } from "../../domain.mjs";
import { paypal, verifyWebhook, sqlDate } from "../../adapters/paypal.mjs";
export const subscriptions = {
  config: () => ({
    clientId: config.paypalId || null,
    planId: config.paypalPlan || null,
    precio: 149,
    moneda: "MXN",
  }),
  async create(user, body) {
    //Validamos que haya dado consentimiento y que no tenga plan Pro vigente
    assert(
      body.consentimiento === true,
      422,
      "Debes aceptar el cobro recurrente.",
    );
    assert(
      !(await repo.active(user.id_usuario)),
      409,
      "Tu cuenta ya tiene Pro vigente.",
    );
    //Creamos la suscripción en PayPal vinculada al id_usuario
    const s = await paypal("/v1/billing/subscriptions", {
      method: "POST",
      headers: {
        "PayPal-Request-Id": `nvjc-${user.id_usuario}-${crypto.randomUUID()}`,
      },
      body: JSON.stringify({
        plan_id: config.paypalPlan,
        custom_id: String(user.id_usuario),
        application_context: {
          brand_name: "NoVibeJustCode",
          user_action: "SUBSCRIBE_NOW",
          return_url: config.origin + "/planes",
          cancel_url: config.origin + "/planes",
        },
      }),
    });
    //La registramos en la DB 
    await repo.save(user.id_usuario, { ...s, inicio: null, fin: null });
    return { id: s.id };
  },
  // Comprueba con PayPal que la compra sea de esa cuenta y ese plan. Si falta confirmar el pago de $149 MXN, deja Pro pendiente.
  async sync(user, id) {
    //Verifica que la suscripción exista y pertenezca a usuario
    const known = await repo.provider(id);
    assert(
      known && known.id_usuario === user.id_usuario,
      404,
      "Suscripción no encontrada.",
    );
    const s = await paypal(
      "/v1/billing/subscriptions/" + encodeURIComponent(id),
    );
    assert(
      s.plan_id === config.paypalPlan &&
        s.custom_id === String(user.id_usuario),
      403,
      "La suscripción no corresponde a esta cuenta o plan.",
    );
    //Accede a la vigencia si hay un pago confirmado de 149
    const payment = s.billing_info?.last_payment;
    const paid =
      payment &&
      Number(payment.amount?.value) === 149 &&
      payment.amount?.currency_code === "MXN";
    const fin = paid ? s.billing_info?.next_billing_time : null;
    const stored = await repo.save(user.id_usuario, { //Actualizamos la suscripción para la fecha
      ...s,
      status: s.status === "ACTIVE" && !paid ? "APPROVAL_PENDING" : s.status,
      inicio: sqlDate(payment?.time),
      fin: sqlDate(fin),
    });
    // Trae de PayPal los pagos de los últimos 180 días y guarda sus importes, monedas, fechas y estados.
    const end = new Date().toISOString(),
      start = new Date(Date.now() - 180 * 86400000).toISOString();
    const txs = await paypal(
      `/v1/billing/subscriptions/${encodeURIComponent(id)}/transactions?start_time=${encodeURIComponent(start)}&end_time=${encodeURIComponent(end)}`,
    );
    for (const p of txs.transactions || [])
      await repo.payment(stored.id_suscripcion, {
        id: p.id,
        importe: p.amount_with_breakdown?.gross_amount?.value || 0,
        moneda: p.amount_with_breakdown?.gross_amount?.currency_code || "MXN",
        estado: p.status,
        fecha: sqlDate(p.time),
      });
    return this.mine(user);
  },
  async mine(user) {
    return {
      activa: await repo.active(user.id_usuario),
      suscripciones: await repo.all(user.id_usuario),
      pagos: await repo.payments(user.id_usuario),
    };
  },
  // Si Pro todavía no está cancelado, pide a PayPal que detenga la renovación. Guarda el estado para mostrarlo en Planes.
  async cancel(user) {
    //Verificamos que realmente haya una suscripción activa
    const sub = await repo.active(user.id_usuario);
    assert(sub, 404, "No existe Pro vigente.");
    //Si no está cancelada, la cancelamos en PayPal
    if (sub.estado !== "CANCELLED")
      await paypal(
        `/v1/billing/subscriptions/${encodeURIComponent(sub.id_proveedor)}/cancel`,
        {
          method: "POST",
          body: JSON.stringify({
            reason: "Cancelación solicitada por el titular.",
          }),
        },
      );
      //Actualizamos en la DB el estado de la suscripción 
    await repo.cancel(sub.id_suscripcion);
    return this.mine(user);
  },
  // Primero comprueba que el aviso sea de PayPal. Solo actualiza el pago y el acceso si reconoce la suscripción.
  async webhook(headers, event) {
    await verifyWebhook(headers, event);
    //Revisamos el ID de la suscripción y revisamos si existe en la DB
    const id = event.resource?.billing_agreement_id || event.resource?.id;
    const known = await repo.provider(id);
    //Si la conocemos, reutilizamos el .sync para actualizar la vigencia y pagos
    if (known) await this.sync({ id_usuario: known.id_usuario }, id);
    return { recibido: true };
  },
};
