import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { isBulkBatch, batchMetadata, emailPayload, smsPayload, addressMetadata } =
      await request.json();
    const apiKey = process.env.BREVO_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing BREVO_API_KEY in Vercel Environment Variables" },
        { status: 500 }
      );
    }

    const headers = {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    };

    const enrichedEmailPayload = {
      ...emailPayload,
      params: {
        ...(emailPayload?.params || {}),
        REMITTANCE_ADDRESS:
          addressMetadata?.remittanceAddress ||
          emailPayload?.params?.REMITTANCE_ADDRESS ||
          "On file with Finance",
        ...(isBulkBatch && batchMetadata
          ? {
              BATCH_ID: batchMetadata.batchId,
              ITEM_COUNT: batchMetadata.itemCount,
              TOTAL_AMOUNT: batchMetadata.totalAmount,
              ITEMS: batchMetadata.items || [],
            }
          : {}),
      },
    };

    const [emailRes, smsRes] = await Promise.all([
      fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers,
        body: JSON.stringify(enrichedEmailPayload),
      }),
      fetch("https://api.brevo.com/v3/transactionalSMS/send", {
        method: "POST",
        headers,
        body: JSON.stringify(smsPayload),
      }),
    ]);

    const emailData = await emailRes.json();
    const smsData = await smsRes.json();

    return NextResponse.json({
      ok: emailRes.ok && smsRes.ok,
      emailStatus: emailRes.status,
      smsStatus: smsRes.status,
      emailData,
      smsData,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
