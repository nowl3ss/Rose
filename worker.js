export default {
  async fetch(req, env) {
    const api = async (method, body = {}) => {
      const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return r.json();
    };
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(env.BOT_TOKEN));
    const secret = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
    const url = new URL(req.url);

    if (url.pathname === "/setup")
      return Response.json(await api("setWebhook", { url: url.origin, secret_token: secret }));

    if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== secret)
      return new Response("ok");

    const update = await req.json();
    const keyboard = async (text = "") => {
      const me = (await api("getMe")).result.username;
      let link = `https://t.me/${me}/rose`;
      if (text) {
        const bytes = new TextEncoder().encode([...text].slice(0, 60).join(""));
        const code = btoa(String.fromCharCode(...bytes))
          .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        link += `?startapp=${code}`;
      }
      return { inline_keyboard: [[{ text: "открыть", url: link }]] };
    };

    if (update.message?.text?.startsWith("/start"))
      await api("sendMessage", {
        chat_id: update.message.chat.id,
        text: "для тебя 🌸",
        reply_markup: await keyboard(),
      });

    if (update.inline_query)
      await api("answerInlineQuery", {
        inline_query_id: update.inline_query.id,
        cache_time: 0,
        results: [{
          type: "article",
          id: "rose",
          title: "для тебя 🌸",
          input_message_content: { message_text: "для тебя 🌸" },
          reply_markup: await keyboard(update.inline_query.query.trim()),
        }],
      });

    return new Response("ok");
  },
};
