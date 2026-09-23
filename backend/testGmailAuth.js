const { authorize } = require("./gmailAuth");

async function main() {
    try {
        const auth = await authorize();

        console.log("✅ Gmail authentication successful!");
        console.log("Authenticated client created.");
    } catch (error) {
        console.error("❌ Gmail authentication failed:");
        console.error(error);
    }
}

main();