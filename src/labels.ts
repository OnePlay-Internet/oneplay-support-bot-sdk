import type { Labels } from "./types";

export const defaultLabels: Labels = {
  title: "Support",
  subtitle: "",
  send: "Send",
  back: "Back",
  restart: "Restart",
  retry: "Try again",
  open: "Open support chat",
  close: "Close support chat",
  inputPlaceholder: "Type here...",
  skipped: "Skipped",
  typing: "Working on it…",
  ticketCreated: "Your ticket has been created. Ticket ID: {{ticketId}}",
  defaultAnswer: "Our support team will help you shortly.",
  actionError: "Something went wrong. Please try again.",
  workflowLoadError: "Support is unavailable right now. Please try again.",
  required: "This field is required.",
  invalidEmail: "Please enter a valid email address.",
  invalidPhone: "Please enter a valid phone number.",
  invalidOrderId: "Order ID must be at least 3 characters.",
  invalidPattern: "Please enter a valid value."
};
