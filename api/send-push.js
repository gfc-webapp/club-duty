import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

webpush.setVapidDetails(
  "mailto:admin@example.com",
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { title, body } = req.body || {};
    const supabase = createClient(
      "https://pqzypysixrqtyjfcmetw.supabase.co",
      "sb_secret_3HGoCzE4LwARDpI-RwGT7w_N6LOywRr"
    );

    const { data: subs, error } = await supabase
      .from("push_subscriptions")
      .select("endpoint, subscription");

    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }

    const payload = JSON.stringify({
      title: title || "部活動委員会",
      body: body || ""
    });

    for (const row of subs || []) {
      try {
        await webpush.sendNotification(row.subscription, payload);
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await supabase
            .from("push_subscriptions")
            .delete()
            .eq("endpoint", row.endpoint);
        }
      }
    }

    return res.status(200).json({ ok: true, count: (subs || []).length });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
