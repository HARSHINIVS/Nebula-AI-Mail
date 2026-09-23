require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { google } = require("googleapis");
const { authorize } = require("./gmailAuth");

const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());


// ========================================
// ROOT ROUTE
// ========================================

app.get("/", (req, res) => {
    res.json({
        message: "Nebula AI Mail Backend is running!"
    });
});


// ========================================
// GET INBOX EMAILS
// ========================================

app.get("/api/emails", async (req, res) => {
    try {
        const auth = await authorize();

        const gmail = google.gmail({
            version: "v1",
            auth,
        });

        const response = await gmail.users.messages.list({
            userId: "me",
            maxResults: 10,
        });

        const messages = response.data.messages || [];

        const emails = [];

        for (const message of messages) {
            const email = await gmail.users.messages.get({
                userId: "me",
                id: message.id,
                format: "metadata",
                metadataHeaders: [
                    "From",
                    "Subject",
                    "Date"
                ],
            });

            const headers = email.data.payload.headers;

            const getHeader = (name) => {
                const header = headers.find(
                    (item) =>
                        item.name.toLowerCase() === name.toLowerCase()
                );

                return header ? header.value : "";
            };

            emails.push({
                id: message.id,
                sender: getHeader("From"),
                subject: getHeader("Subject"),
                date: getHeader("Date"),
            });
        }

        res.json(emails);

    } catch (error) {
        console.error("Failed to fetch emails:", error);

        res.status(500).json({
            error: "Failed to fetch Gmail messages"
        });
    }
});


// ========================================
// SEARCH EMAILS
// ========================================

app.get("/api/search", async (req, res) => {
    try {
        const { q } = req.query;

        if (!q) {
            return res.status(400).json({
                error: "Search query is required"
            });
        }

        const auth = await authorize();

        const gmail = google.gmail({
            version: "v1",
            auth,
        });

        const response = await gmail.users.messages.list({
            userId: "me",
            q: q,
            maxResults: 10,
        });

        const messages = response.data.messages || [];

        const emails = [];

        for (const message of messages) {
            const email = await gmail.users.messages.get({
                userId: "me",
                id: message.id,
                format: "metadata",
                metadataHeaders: [
                    "From",
                    "To",
                    "Subject",
                    "Date"
                ],
            });

            const headers = email.data.payload.headers;

            const getHeader = (name) => {
                const header = headers.find(
                    (item) =>
                        item.name.toLowerCase() === name.toLowerCase()
                );

                return header ? header.value : "";
            };

            emails.push({
                id: message.id,
                sender: getHeader("From"),
                recipient: getHeader("To"),
                subject: getHeader("Subject"),
                date: getHeader("Date"),
            });
        }

        res.json(emails);

    } catch (error) {
        console.error("Failed to search emails:", error);

        res.status(500).json({
            error: "Failed to search emails"
        });
    }
});


// ========================================
// GET SINGLE EMAIL
// ========================================

app.get("/api/emails/:id", async (req, res) => {
    try {
        const auth = await authorize();

        const gmail = google.gmail({
            version: "v1",
            auth,
        });

        const response = await gmail.users.messages.get({
            userId: "me",
            id: req.params.id,
            format: "full",
        });

        const message = response.data;
        const headers = message.payload.headers;

        const getHeader = (name) => {
            const header = headers.find(
                (item) =>
                    item.name.toLowerCase() === name.toLowerCase()
            );

            return header ? header.value : "";
        };

        let body = "";

        if (message.payload.body?.data) {
            body = Buffer.from(
                message.payload.body.data,
                "base64url"
            ).toString("utf-8");
        }

        res.json({
            id: message.id,
            sender: getHeader("From"),
            subject: getHeader("Subject"),
            date: getHeader("Date"),
            body,
        });

    } catch (error) {
        console.error("Failed to fetch email:", error);

        res.status(500).json({
            error: "Failed to fetch email"
        });
    }
});


// ========================================
// GET SENT EMAILS
// ========================================

app.get("/api/sent", async (req, res) => {
    try {
        const auth = await authorize();

        const gmail = google.gmail({
            version: "v1",
            auth,
        });

        const response = await gmail.users.messages.list({
            userId: "me",
            labelIds: ["SENT"],
            maxResults: 10,
        });

        const messages = response.data.messages || [];

        const emails = [];

        for (const message of messages) {
            const email = await gmail.users.messages.get({
                userId: "me",
                id: message.id,
                format: "metadata",
                metadataHeaders: [
                    "To",
                    "Subject",
                    "Date"
                ],
            });

            const headers = email.data.payload.headers;

            const getHeader = (name) => {
                const header = headers.find(
                    (item) =>
                        item.name.toLowerCase() === name.toLowerCase()
                );

                return header ? header.value : "";
            };

            emails.push({
                id: message.id,
                recipient: getHeader("To"),
                subject: getHeader("Subject"),
                date: getHeader("Date"),
            });
        }

        res.json(emails);

    } catch (error) {
        console.error("Failed to fetch sent emails:", error);

        res.status(500).json({
            error: "Failed to fetch sent emails"
        });
    }
});


// ========================================
// SEND EMAIL
// ========================================

app.post("/api/send", async (req, res) => {
    try {
        const { to, subject, body } = req.body;

        if (!to || !subject || !body) {
            return res.status(400).json({
                error: "To, subject and body are required"
            });
        }

        const auth = await authorize();

        const gmail = google.gmail({
            version: "v1",
            auth,
        });

        const message = [
            `To: ${to}`,
            `Subject: ${subject}`,
            "Content-Type: text/plain; charset=utf-8",
            "",
            body,
        ].join("\n");

        const encodedMessage = Buffer.from(message)
            .toString("base64url");

        const response = await gmail.users.messages.send({
            userId: "me",
            requestBody: {
                raw: encodedMessage,
            },
        });

        res.json({
            success: true,
            messageId: response.data.id,
        });

    } catch (error) {
        console.error("Failed to send email:", error);

        res.status(500).json({
            error: "Failed to send email"
        });
    }
});


// ========================================
// AI ASSISTANT - GEMINI
// ========================================

app.post("/api/assistant", async (req, res) => {
    try {
        const { message, currentEmail } = req.body;

        if (!message) {
            return res.status(400).json({
                error: "Message is required"
            });
        }

        const response = await ai.models.generateContent({
            model: "gemini-3.6-flash",

            contents: `
You are Nebula AI Mail Assistant.

You control a Gmail web application.

Convert the user's request into ONE JSON action.

Allowed actions:

1. search_emails
{
  "action": "search_emails",
  "query": "Gmail search query",
  "reply": "short explanation"
}

2. compose
{
  "action": "compose",
  "to": "",
  "subject": "",
  "body": "",
  "reply": "short explanation"
}

3. navigate
{
  "action": "navigate",
  "view": "inbox | sent | compose",
  "reply": "short explanation"
}

4. open_email
{
  "action": "open_email",
  "query": "Gmail search query",
  "reply": "short explanation"
}

5. chat
{
  "action": "chat",
  "reply": "normal answer"
}

Examples:

User:
Show me emails from Google

Return:
{
  "action": "search_emails",
  "query": "from:google.com",
  "reply": "Searching for emails from Google."
}

User:
Open the latest email from Google

Return:
{
  "action": "open_email",
  "query": "from:google.com",
  "reply": "Opening the latest email from Google."
}

User:
Open my sent emails

Return:
{
  "action": "navigate",
  "view": "sent",
  "reply": "Opening your sent emails."
}

User:
Compose an email to john@example.com saying the meeting is tomorrow

Return:
{
  "action": "compose",
  "to": "john@example.com",
  "subject": "Meeting Tomorrow",
  "body": "The meeting is tomorrow.",
  "reply": "I prepared the email for you."
}

User:
Hello

Return:
{
  "action": "chat",
  "reply": "Hello! How can I help with your email?"
}

IMPORTANT:
Return ONLY valid JSON.

CURRENT EMAIL CONTEXT:

${currentEmail
    ? JSON.stringify(currentEmail, null, 2)
    : "No email is currently open."}

If the user refers to:
- "this email"
- "this mail"
- "the current email"
- "this message"

use the CURRENT EMAIL CONTEXT.

For example:
- "Summarize this email"
- "Who sent this email?"
- "What is this email about?"
- "When was this email sent?"

If there is no current email context, explain that no email is currently open.

User message:
${message}
            `,
        });

        let text = response.text.trim();

        text = text
            .replace(/^```json/, "")
            .replace(/^```/, "")
            .replace(/```$/, "")
            .trim();

        const action = JSON.parse(text);


        // ========================================
        // SEARCH EMAILS
        // ========================================

        if (action.action === "search_emails") {

            const auth = await authorize();

            const gmail = google.gmail({
                version: "v1",
                auth
            });

            const response =
                await gmail.users.messages.list({
                    userId: "me",
                    q: action.query,
                    maxResults: 10
                });

            const messages =
                response.data.messages || [];

            const emails = [];

            for (const message of messages) {

                const email =
                    await gmail.users.messages.get({
                        userId: "me",
                        id: message.id,
                        format: "metadata",
                        metadataHeaders: [
                            "From",
                            "To",
                            "Subject",
                            "Date"
                        ]
                    });

                const headers =
                    email.data.payload.headers || [];

                const getHeader = (name) => {

                    const header =
                        headers.find(
                            item =>
                                item.name.toLowerCase() ===
                                name.toLowerCase()
                        );

                    return header
                        ? header.value
                        : "";
                };

                emails.push({
                    id: message.id,
                    sender: getHeader("From"),
                    recipient: getHeader("To"),
                    subject: getHeader("Subject"),
                    date: getHeader("Date")
                });
            }

            return res.json({
                ...action,
                emails
            });
        }

        // ========================================
        // OPEN EMAIL
        // ========================================
        if (action.action === "open_email") {

            const auth = await authorize();

            const gmail = google.gmail({
                version: "v1",
                auth
            });

            const response =
                await gmail.users.messages.list({
                    userId: "me",
                    q: action.query,
                    maxResults: 1
                });

            const messages =
                response.data.messages || [];

            if (messages.length === 0) {
                return res.json({
                    ...action,
                    email: null,
                    reply: "I couldn't find a matching email."
                });
            }

            const emailResponse =
                await gmail.users.messages.get({
                    userId: "me",
                    id: messages[0].id,
                    format: "full"
                });

            const message =
                emailResponse.data;

            const headers =
                message.payload.headers || [];

            const getHeader = (name) => {
                const header =
                    headers.find(
                        item =>
                            item.name.toLowerCase() ===
                            name.toLowerCase()
                    );

                return header
                    ? header.value
                    : "";
            };
       

            // ========================================
            // EXTRACT EMAIL BODY
            // ========================================

            const extractBody = (payload) => {

                if (payload.body?.data) {

                    return Buffer
                        .from(
                            payload.body.data,
                            "base64url"
                        )
                        .toString("utf-8");
                }

                if (payload.parts) {

                    for (const part of payload.parts) {

                        if (
                            part.mimeType ===
                            "text/plain"
                        ) {

                            const result =
                                extractBody(part);

                            if (result) {
                                return result;
                            }
                        }
                    }

                    for (const part of payload.parts) {

                        if (
                            part.mimeType ===
                            "text/html"
                        ) {

                            const result =
                                extractBody(part);

                            if (result) {
                                return result;
                            }
                        }
                    }

                    for (const part of payload.parts) {

                        if (part.parts) {

                            const result =
                                extractBody(part);

                            if (result) {
                                return result;
                            }
                        }
                    }
                }

                return "";
            };


            const body =
                extractBody(message.payload);


            return res.json({

                ...action,

                email: {
                    id: message.id,
                    sender: getHeader("From"),
                    recipient: getHeader("To"),
                    subject: getHeader("Subject"),
                    date: getHeader("Date"),
                    body
                }

            });
        }

        // ========================================
        // NORMAL AI CHAT / COMPOSE / NAVIGATE
        // ========================================

        return res.json(action);

    } catch (error) {

        console.error(
            "AI Assistant error:",
            error
        );

        res.status(500).json({
            error:
                error.message ||
                "Failed to process AI request"
        });
    }
});


// ========================================
// START SERVER
// ========================================

app.listen(PORT, () => {
    console.log(
        `Backend server running on http://localhost:5000`
    );
});