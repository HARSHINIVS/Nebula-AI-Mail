import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = "http://localhost:5000";

function App() {
    const [activeView, setActiveView] = useState("Inbox");
    const [selectedEmail, setSelectedEmail] = useState(null);

    // Shared Inbox state
    const [emails, setEmails] = useState([]);

    // Shared Compose state
    const [composeData, setComposeData] = useState({
        to: "",
        subject: "",
        body: ""
    });

    // ========================================
    // AI ASSISTANT STATE
    // ========================================

    const [aiInput, setAiInput] = useState("");

    const [aiMessages, setAiMessages] = useState([
        {
            type: "ai",
            text: "Hello! I am Nebula, your AI Mail Assistant. How can I help you?"
        }
    ]);

    const [aiLoading, setAiLoading] = useState(false);

    // ========================================
    // SEND MESSAGE TO AI
    // ========================================

const sendAIMessage = async () => {
    const message = aiInput.trim();

    if (!message || aiLoading) {
        return;
    }

    setAiMessages((previous) => [
        ...previous,
        {
            type: "user",
            text: message
        }
    ]);

    setAiInput("");
    setAiLoading(true);

    try {
        const response = await fetch(
            `${API_BASE}/api/assistant`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    message,

                    // ========================================
                    // CURRENT EMAIL CONTEXT
                    // ========================================

                    currentEmail: selectedEmail
                        ? {
                            id: selectedEmail.id,
                            sender: selectedEmail.sender,
                            recipient: selectedEmail.recipient,
                            subject: selectedEmail.subject,
                            date: selectedEmail.date,
                            body: selectedEmail.body
                        }
                        : null
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Failed to get AI response"
            );
        }

        // ========================================
        // AI SEARCH EMAILS
        // ========================================

        if (data.action === "search_emails") {
            setEmails(data.emails || []);
            setActiveView("Inbox");
            setSelectedEmail(null);
        }

        // ========================================
        // AI COMPOSE
        // ========================================

        if (data.action === "compose") {
            setComposeData({
                to: data.to || "",
                subject: data.subject || "",
                body: data.body || ""
            });

            setActiveView("Compose");
            setSelectedEmail(null);
        }

        // ========================================
        // AI NAVIGATION
        // ========================================

        if (data.action === "navigate") {
            const viewMap = {
                inbox: "Inbox",
                sent: "Sent",
                compose: "Compose"
            };

            const targetView =
                viewMap[data.view] || "Inbox";

            setActiveView(targetView);
            setSelectedEmail(null);
        }

        // ========================================
        // AI OPEN EMAIL
        // ========================================

        if (
            data.action === "open_email" &&
            data.email
        ) {
            setSelectedEmail(data.email);
            setActiveView("Inbox");
        }

        // ========================================
        // AI RESPONSE
        // ========================================

        setAiMessages((previous) => [
            ...previous,
            {
                type: "ai",
                text: data.reply || "Done."
            }
        ]);

    } catch (error) {
        console.error(
            "AI Assistant error:",
            error
        );

        const errorText = (
            error.message || ""
        ).toLowerCase();

        let friendlyMessage;

        // Gemini 429 quota error
        if (
            errorText.includes("429") ||
            errorText.includes("resource_exhausted") ||
            errorText.includes("quota")
        ) {
            friendlyMessage =
                "AI quota is temporarily exhausted. Please try again after the Gemini quota resets.";
        }

        // Gemini 503 temporary availability error
        else if (
            errorText.includes("503") ||
            errorText.includes("unavailable") ||
            errorText.includes("high demand")
        ) {
            friendlyMessage =
                "Gemini is temporarily busy. Please try again in a moment.";
        }

        // Other errors
        else {
            friendlyMessage =
                error.message ||
                "Sorry, I couldn't process your request.";
        }

        setAiMessages((previous) => [
            ...previous,
            {
                type: "ai",
                text: "❌ " + friendlyMessage
            }
        ]);

    } finally {
        setAiLoading(false);
    }
};

    // ========================================
    // ENTER KEY
    // ========================================

    const handleAIKeyDown = (event) => {
        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {
            event.preventDefault();
            sendAIMessage();
        }
    };

    // ========================================
    // QUICK PROMPT
    // ========================================

    const sendQuickPrompt = (message) => {
        setAiInput(message);
    };

    // ========================================
    // OPEN NORMAL COMPOSE
    // ========================================

    const openCompose = () => {
        setComposeData({
            to: "",
            subject: "",
            body: ""
        });

        setActiveView("Compose");
        setSelectedEmail(null);
    };

    return (
        <div className="app">

            {/* ========================================
                SIDEBAR
            ======================================== */}

            <aside className="sidebar">

                <div className="logo">
                    <h2>Nebula AI Mail</h2>
                </div>

                <button
                    className="compose-button"
                    onClick={openCompose}
                >
                    + Compose
                </button>

                <nav>

                    {/* INBOX */}

                    <button
                        className={
                            activeView === "Inbox"
                                ? "nav-button active"
                                : "nav-button"
                        }
                        onClick={() => {
                            setActiveView("Inbox");
                            setSelectedEmail(null);
                        }}
                    >
                        📥 Inbox
                    </button>

                    {/* SENT */}

                    <button
                        className={
                            activeView === "Sent"
                                ? "nav-button active"
                                : "nav-button"
                        }
                        onClick={() => {
                            setActiveView("Sent");
                            setSelectedEmail(null);
                        }}
                    >
                        📤 Sent
                    </button>

                </nav>

            </aside>


            {/* ========================================
                MAIN CONTENT
            ======================================== */}

            <main className="main-content">

                <header className="topbar">

                    <h1>{activeView}</h1>

                    <div className="user-info">
                        Gmail Account
                    </div>

                </header>


                <section className="content-area">

                    {/* INBOX */}

                    {activeView === "Inbox" && (
                        selectedEmail ? (
                            <EmailDetail
                                email={selectedEmail}
                                onBack={() =>
                                    setSelectedEmail(null)
                                }
                            />
                        ) : (
                            <Inbox
                                emails={emails}
                                setEmails={setEmails}
                                onSelectEmail={
                                    setSelectedEmail
                                }
                            />
                        )
                    )}


                    {/* SENT */}

                    {activeView === "Sent" && (
                        <Sent />
                    )}


                    {/* COMPOSE */}

                    {activeView === "Compose" && (
                        <Compose
                            composeData={composeData}
                            setComposeData={
                                setComposeData
                            }
                        />
                    )}

                </section>

            </main>


            {/* ========================================
                AI ASSISTANT
            ======================================== */}

            <aside className="assistant">

                <div className="assistant-header">
                    <h2>🤖 AI Assistant</h2>
                </div>


                <div className="chat-area">

                    {aiMessages.map(
                        (message, index) => (
                            <div
                                key={index}
                                className={
                                    message.type === "user"
                                        ? "user-message"
                                        : "ai-message"
                                }
                            >
                                {message.text}
                            </div>
                        )
                    )}


                    {aiLoading && (
                        <div className="ai-message">
                            Thinking...
                        </div>
                    )}


                    <div className="example-message">

                        <strong>
                            Try asking:
                        </strong>

                        <button
                            onClick={() =>
                                sendQuickPrompt(
                                    "Show me emails from Google"
                                )
                            }
                        >
                            Search Google emails
                        </button>

                        <button
                            onClick={() =>
                                sendQuickPrompt(
                                    "Compose an email"
                                )
                            }
                        >
                            Compose an email
                        </button>

                        <button
                            onClick={() =>
                                sendQuickPrompt(
                                    "Open my sent emails"
                                )
                            }
                        >
                            Open sent emails
                        </button>

                    </div>

                </div>


                <div className="chat-input">

                    <input
                        type="text"
                        placeholder="Ask your AI assistant..."
                        value={aiInput}
                        onChange={(event) =>
                            setAiInput(event.target.value)
                        }
                        onKeyDown={handleAIKeyDown}
                        disabled={aiLoading}
                    />

                    <button
                        onClick={sendAIMessage}
                        disabled={
                            aiLoading ||
                            !aiInput.trim()
                        }
                    >
                        {aiLoading
                            ? "..."
                            : "Send"}
                    </button>

                </div>

            </aside>

        </div>
    );
}


// ========================================
// INBOX
// ========================================

function Inbox({
    emails,
    setEmails,
    onSelectEmail
}) {

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadInbox = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE}/api/emails`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error ||
                    "Failed to fetch emails"
                );
            }

            setEmails(data);

        } catch (error) {

            console.error(
                "Inbox error:",
                error
            );

            setError(
                error.message ||
                "Unable to load emails"
            );

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
    loadInbox();

    const interval = setInterval(() => {
        loadInbox();
    }, 30000);

    return () => clearInterval(interval);
}, []);


    if (loading) {

        return (
            <div className="empty-state">
                <h2>
                    Loading emails...
                </h2>
            </div>
        );

    }


    if (error) {

        return (
            <div className="empty-state">

                <h2>
                    {error}
                </h2>

                <button
                    onClick={loadInbox}
                >
                    Retry
                </button>

            </div>
        );

    }


    return (

        <div className="mail-list">

            {emails.length === 0 ? (

                <div className="empty-state">
                    <h2>
                        No emails found
                    </h2>
                </div>

            ) : (

                emails.map((email) => (

                    <div
                        className="email-row"
                        key={email.id}
                        onClick={async () => {

                            try {

                                const response =
                                    await fetch(
                                        `${API_BASE}/api/emails/${email.id}`
                                    );

                                const data =
                                    await response.json();

                                if (!response.ok) {
                                    throw new Error(
                                        data.error ||
                                        "Failed to open email"
                                    );
                                }

                                onSelectEmail(data);

                            } catch (error) {

                                console.error(
                                    "Failed to open email:",
                                    error
                                );

                            }

                        }}
                    >

                        <div className="email-sender">
                            {email.sender}
                        </div>

                        <div className="email-info">

                            <strong>
                                {email.subject ||
                                    "(No subject)"}
                            </strong>

                        </div>

                        <div className="email-date">
                            {email.date}
                        </div>

                    </div>

                ))

            )}

        </div>

    );
}


// ========================================
// SENT
// ========================================

function Sent() {

    const [emails, setEmails] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadSent = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE}/api/sent`
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error ||
                    "Failed to fetch sent emails"
                );
            }

            setEmails(data);

        } catch (error) {

            console.error(
                "Sent email error:",
                error
            );

            setError(
                error.message ||
                "Unable to load sent emails"
            );

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
    loadSent();

    const interval = setInterval(() => {
        loadSent();
    }, 30000);

    return () => clearInterval(interval);
}, []);


    if (loading) {

        return (
            <div className="empty-state">
                <h2>
                    Loading sent emails...
                </h2>
            </div>
        );

    }


    if (error) {

        return (
            <div className="empty-state">

                <h2>
                    {error}
                </h2>

                <button
                    onClick={loadSent}
                >
                    Retry
                </button>

            </div>
        );

    }


    return (

        <div className="mail-list">

            {emails.length === 0 ? (

                <div className="empty-state">
                    <h2>
                        No sent emails found
                    </h2>
                </div>

            ) : (

                emails.map((email) => (

                    <div
                        className="email-row"
                        key={email.id}
                    >

                        <div className="email-sender">
                            To:{" "}
                            {email.recipient ||
                                "Unknown"}
                        </div>

                        <div className="email-info">

                            <strong>
                                {email.subject ||
                                    "(No subject)"}
                            </strong>

                        </div>

                        <div className="email-date">
                            {email.date}
                        </div>

                    </div>

                ))

            )}

        </div>

    );
}


// ========================================
// COMPOSE
// ========================================
function Compose({
    composeData,
    setComposeData
}) {
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState("");

    const [composeMode, setComposeMode] = useState("normal");
    // normal = floating compose
    // minimized = small bottom bar
    // maximized = full content area

    const sendEmail = async () => {
        const to = composeData.to.trim();
        const subject = composeData.subject.trim();
        const body = composeData.body.trim();

        if (!to || !subject || !body) {
            setMessage(
                "⚠️ Please fill To, Subject and Body."
            );
            return;
        }

        setSending(true);
        setMessage("");

        try {
            console.log(
                "Sending email:",
                {
                    to,
                    subject,
                    body
                }
            );

            const response = await fetch(
                `${API_BASE}/api/send`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        to,
                        subject,
                        body
                    })
                }
            );

            const data =
                await response.json();

            console.log(
                "Send API response:",
                data
            );

            if (!response.ok) {
                throw new Error(
                    data.error ||
                    "Failed to send email"
                );
            }

            setMessage(
                "✅ Email sent successfully!"
            );

            setComposeData({
                to: "",
                subject: "",
                body: ""
            });

        } catch (error) {
            console.error(
                "Send email error:",
                error
            );

            setMessage(
                `❌ ${
                    error.message ||
                    "Failed to send email"
                }`
            );

        } finally {
            setSending(false);
        }
    };


    /* =====================================================
       MINIMIZED COMPOSE
       ===================================================== */

    if (composeMode === "minimized") {
        return (
            <div className="compose-minimized">

                <div className="compose-minimized-title">
                    <span>New Message</span>

                    <span className="compose-minimized-subject">
                        {composeData.subject ||
                            "New email"}
                    </span>
                </div>

                <div className="compose-window-actions">

                    <button
                        type="button"
                        title="Restore"
                        onClick={() =>
                            setComposeMode("normal")
                        }
                    >
                        □
                    </button>

                    <button
                        type="button"
                        title="Close"
                        onClick={() =>
                            setComposeMode("closed")
                        }
                    >
                        ×
                    </button>

                </div>

            </div>
        );
    }


    /* =====================================================
       CLOSED COMPOSE
       ===================================================== */

    if (composeMode === "closed") {
        return null;
    }


    /* =====================================================
       NORMAL / MAXIMIZED COMPOSE
       ===================================================== */

    return (
        <div
            className={
                composeMode === "maximized"
                    ? "compose-window maximized"
                    : "compose-window"
            }
        >

            {/* =================================================
                COMPOSE HEADER
               ================================================= */}

            <div className="compose-window-header">

                <div className="compose-window-title">
                    New Message
                </div>

                <div className="compose-window-actions">

                    {/* Minimize */}

                    <button
                        type="button"
                        title="Minimize"
                        onClick={() =>
                            setComposeMode(
                                "minimized"
                            )
                        }
                    >
                        —
                    </button>


                    {/* Maximize / Restore */}

                    <button
                        type="button"
                        title={
                            composeMode ===
                            "maximized"
                                ? "Restore"
                                : "Maximize"
                        }
                        onClick={() =>
                            setComposeMode(
                                composeMode ===
                                "maximized"
                                    ? "normal"
                                    : "maximized"
                            )
                        }
                    >
                        {composeMode ===
                        "maximized"
                            ? "❐"
                            : "□"}
                    </button>


                    {/* Close */}

                    <button
                        type="button"
                        title="Close"
                        onClick={() =>
                            setComposeMode("closed")
                        }
                    >
                        ×
                    </button>

                </div>

            </div>


            {/* =================================================
                COMPOSE BODY
               ================================================= */}

            <div className="compose-window-body">

                {/* TO */}

                <input
                    type="email"
                    placeholder="Recipients"
                    value={composeData.to}
                    onChange={(event) =>
                        setComposeData({
                            ...composeData,
                            to: event.target.value
                        })
                    }
                />


                {/* SUBJECT */}

                <input
                    type="text"
                    placeholder="Subject"
                    value={composeData.subject}
                    onChange={(event) =>
                        setComposeData({
                            ...composeData,
                            subject:
                                event.target.value
                        })
                    }
                />


                {/* BODY */}

                <textarea
                    placeholder="Write your email..."
                    value={composeData.body}
                    onChange={(event) =>
                        setComposeData({
                            ...composeData,
                            body: event.target.value
                        })
                    }
                />

            </div>


            {/* =================================================
                COMPOSE FOOTER
               ================================================= */}

            <div className="compose-window-footer">

                <button
                    className="send-button"
                    onClick={sendEmail}
                    disabled={sending}
                >
                    {sending
                        ? "Sending..."
                        : "Send"}
                </button>

                {message && (
                    <span className="send-status">
                        {message}
                    </span>
                )}

            </div>

        </div>
    );
}

// ========================================
// EMAIL DETAIL
// ========================================

function EmailDetail({
    email,
    onBack
}) {

    return (

        <div className="email-detail">

            <button
                onClick={onBack}
                className="back-button"
            >
                ← Back to Inbox
            </button>


            <h2>
                {email.subject ||
                    "(No subject)"}
            </h2>


            <p>
                <strong>
                    From:
                </strong>{" "}
                {email.sender}
            </p>


            <p>
                <strong>
                    Date:
                </strong>{" "}
                {email.date}
            </p>


            <hr />


            <div className="email-body">

                {email.body ||
                    "No readable email body available."}

            </div>

        </div>

    );
}


export default App;