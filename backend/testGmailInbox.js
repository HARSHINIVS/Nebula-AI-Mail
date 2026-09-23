const { google } = require("googleapis");
const { authorize } = require("./gmailAuth");

async function main() {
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

        console.log(`📬 Found ${messages.length} emails`);

        for (const message of messages) {
            const email = await gmail.users.messages.get({
                userId: "me",
                id: message.id,
                format: "metadata",
                metadataHeaders: ["From", "Subject", "Date"],
            });

            const headers = email.data.payload.headers;

            const from = headers.find(
                (header) => header.name === "From"
            );

            const subject = headers.find(
                (header) => header.name === "Subject"
            );

            const date = headers.find(
                (header) => header.name === "Date"
            );

            console.log("--------------------------------");
            console.log("From:", from?.value || "Unknown");
            console.log("Subject:", subject?.value || "No subject");
            console.log("Date:", date?.value || "Unknown");
        }
    } catch (error) {
        console.error("❌ Failed to fetch Gmail messages:");
        console.error(error);
    }
}

main();