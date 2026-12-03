import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  MessageCircle,
  X,
  Send,
  UserRound,
  LoaderCircle,
} from "lucide-react";

import { api, API_BASE_URL } from "../services/api";
import "./BoardChat.css";

function BoardChat({ boardId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  const hasToken = Boolean(localStorage.getItem("token"));

  // Scroll to the latest message when messages change.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  // Connect to the board chat only while the panel is open.
  useEffect(() => {
    if (!isOpen || !boardId) return;

    const token = localStorage.getItem("token");

    if (!token) return;

    let active = true;

    const socket = io(API_BASE_URL, {
      auth: {
        token,
      },
    });

    socketRef.current = socket;

    // Avoid adding the same message twice.
    function addMessage(newMessage) {
      if (!active) return;

      setMessages((previous) => {
        const alreadyExists = previous.some(
          (message) => message.id === newMessage.id
        );

        if (alreadyExists) return previous;

        return [...previous, newMessage];
      });
    }

    socket.on("connect", () => {
      if (!active) return;

      setConnectionStatus("connected");

      // Join only the board associated with this component.
      socket.emit("board:join", { boardId }, (response) => {
        if (!active) return;

        if (!response?.success) {
          setError(
            response?.message || "Could not join this board's chat."
          );
        }
      });
    });

    socket.on("connect_error", (socketError) => {
      if (!active) return;

      console.error("Board chat connection error:", socketError);

      setConnectionStatus("disconnected");
      setError(
        socketError.message || "Unable to connect to board chat."
      );
    });

    socket.on("disconnect", () => {
      if (!active) return;

      setConnectionStatus("disconnected");
    });

    socket.on("chat:message", addMessage);

    // Load the previous messages from PostgreSQL.
    async function fetchMessages() {
      try {
        const response = await api.get(`/messages/boards/${boardId}`);

        if (!active) return;

        const history = response.messages || [];

        setMessages((previous) => {
          // Merge history with messages that may have arrived
          // through Socket.IO while the request was running.
          const combined = new Map();

          history.forEach((message) => {
            combined.set(message.id, message);
          });

          previous.forEach((message) => {
            combined.set(message.id, message);
          });

          return Array.from(combined.values()).sort(
            (a, b) =>
              new Date(a.createdAt).getTime() -
              new Date(b.createdAt).getTime()
          );
        });
      } catch (fetchError) {
        if (active) {
          setError(
            fetchError.message || "Unable to load chat messages."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMessages();

    return () => {
      active = false;

      socket.off("connect");
      socket.off("connect_error");
      socket.off("disconnect");
      socket.off("chat:message");

      // Leave the board room before disconnecting.
      if (socket.connected) {
        socket.emit("board:leave", { boardId });
      }

      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [isOpen, boardId]);

  // Handle opening and closing the chat panel.
  function toggleChat() {
    if (isOpen) {
      setIsOpen(false);
      setConnectionStatus("disconnected");
      setLoading(false);
      return;
    }

    setError("");
    setLoading(hasToken);
    setConnectionStatus(
      hasToken ? "connecting" : "disconnected"
    );
    setIsOpen(true);
  }

  async function sendMessage(event) {
    event.preventDefault();

    const content = messageInput.trim();

    if (!content || sending) return;

    if (content.length > 2000) {
      setError("Messages cannot exceed 2,000 characters.");
      return;
    }

    const socket = socketRef.current;

    if (!socket || !socket.connected) {
      setError("Chat is not connected. Please try again.");
      return;
    }

    setSending(true);
    setError("");

    socket.emit(
      "chat:send",
      {
        boardId,
        content,
      },
      (response) => {
        setSending(false);

        if (!response?.success) {
          setError(
            response?.message || "Could not send your message."
          );
          return;
        }

        setMessageInput("");
      }
    );
  }

  function formatMessageTime(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  const displayedError =
    error ||
    (isOpen && !hasToken
      ? "Please log in to access board chat."
      : "");

  return (
    <div className="board-chat-container">
      {isOpen && (
        <section
          className="board-chat-panel"
          role="dialog"
          aria-label="Board group chat"
        >
          <header className="board-chat-header">
            <div className="board-chat-heading">
              <div className="board-chat-heading-icon">
                <MessageCircle size={21} />
              </div>

              <div>
                <h2>Board chat</h2>
                <span className="board-chat-subtitle">
                  Your event crew, all in one place
                </span>
              </div>
            </div>

            <button
              type="button"
              className="board-chat-close"
              onClick={toggleChat}
              aria-label="Close board chat"
            >
              <X size={21} />
            </button>
          </header>

          <div className="board-chat-status">
            <span
              className={`board-chat-status-dot ${connectionStatus}`}
            />
            {connectionStatus === "connected"
              ? "Connected"
              : connectionStatus === "connecting"
                ? "Connecting..."
                : "Disconnected"}
          </div>

          <div className="board-chat-messages">
            {!hasToken ? (
              <div className="board-chat-empty">
                <div className="board-chat-empty-icon">
                  <MessageCircle size={28} />
                </div>
                <h3>Login required</h3>
                <p>Please log in to access board chat.</p>
              </div>
            ) : loading ? (
              <div className="board-chat-loading">
                <LoaderCircle size={22} className="chat-spinner" />
                <span>Loading messages...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="board-chat-empty">
                <div className="board-chat-empty-icon">
                  <MessageCircle size={28} />
                </div>
                <h3>No messages yet</h3>
                <p>
                  Start the conversation with your event crew!
                </p>
              </div>
            ) : (
              messages.map((message) => (
                <article
                  className="board-chat-message"
                  key={message.id}
                >
                  <div className="board-chat-avatar">
                    {message.senderPicture ? (
                      <img
                        src={message.senderPicture}
                        alt=""
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <UserRound size={17} />
                    )}
                  </div>

                  <div className="board-chat-message-content">
                    <div className="board-chat-message-meta">
                      <strong>
                        {message.senderName || "Team member"}
                      </strong>
                      <time dateTime={message.createdAt}>
                        {formatMessageTime(message.createdAt)}
                      </time>
                    </div>

                    <p>{message.content}</p>
                  </div>
                </article>
              ))
            )}

            <div ref={messagesEndRef} />
          </div>

          {displayedError && (
            <p className="board-chat-error" role="alert">
              {displayedError}
            </p>
          )}

          <form
            className="board-chat-form"
            onSubmit={sendMessage}
          >
            <div className="board-chat-input-wrapper">
              <input
                type="text"
                value={messageInput}
                onChange={(event) => setMessageInput(event.target.value)}
                placeholder="Write a message..."
                maxLength={2000}
                aria-label="Write a chat message"
                disabled={
                  !hasToken ||
                  sending ||
                  connectionStatus !== "connected"
                }
              />

              <span className="board-chat-character-count">
                {messageInput.length}/2000
              </span>
            </div>

            <button
              type="submit"
              className="board-chat-send"
              disabled={
                !hasToken ||
                sending ||
                !messageInput.trim() ||
                connectionStatus !== "connected"
              }
              aria-label="Send message"
            >
              {sending ? (
                <LoaderCircle size={19} className="chat-spinner" />
              ) : (
                <Send size={19} />
              )}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`board-chat-toggle ${isOpen ? "is-open" : ""}`}
        onClick={toggleChat}
        aria-label={isOpen ? "Close board chat" : "Open board chat"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={25} />}
        {!isOpen && <span>Board chat</span>}
      </button>
    </div>
  );
}

export default BoardChat;
