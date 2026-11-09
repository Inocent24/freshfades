import nodemailer from "nodemailer"
import { env } from "../config/env"
import { passwordResetEmailHtml, passwordWasResetEmailHtml, welcomeEmailHtml } from "./email-templates"

interface SendMailInput {
    to: string
    subject: string
    html: string
    text?: string
}

/** Strips HTML tags for a plain-text fallback when one isn't supplied explicitly. */
function toPlainText(html: string): string {
    return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

/**
 * Sends an email via (in order of preference): Resend in production, Mailtrap SMTP when
 * configured, or nodemailer's jsonTransport in dev so flows never crash without credentials.
 */
export async function sendMail({ to, subject, html, text }: SendMailInput): Promise<void> {
    const plainText = text ?? toPlainText(html)

    if (env.NODE_ENV === "production" && env.RESEND_API_KEY) {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${env.RESEND_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ from: env.MAIL_FROM, to, subject, html, text: plainText }),
        })
        if (!response.ok) {
            const body = await response.text().catch(() => "")
            throw new Error(`Resend request failed (${response.status}): ${body}`)
        }
        return
    }

    if (env.MAILTRAP_HOST && env.MAILTRAP_PORT && env.MAILTRAP_USER && env.MAILTRAP_PASS) {
        const transport = nodemailer.createTransport({
            host: env.MAILTRAP_HOST,
            port: env.MAILTRAP_PORT,
            auth: { user: env.MAILTRAP_USER, pass: env.MAILTRAP_PASS },
        })
        await transport.sendMail({ from: env.MAIL_FROM, to, subject, html, text: plainText })
        return
    }

    if (env.NODE_ENV === "production") throw new Error("Email is not configured")

    const transport = nodemailer.createTransport({ jsonTransport: true })
    const info = await transport.sendMail({ from: env.MAIL_FROM, to, subject, html, text: plainText })
    console.log("[mailer] email (no SMTP creds configured):", info.message)
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    await sendMail({
        to,
        subject: "Reset your FreshFades password",
        html: passwordResetEmailHtml(resetUrl),
    })
}

export async function sendWelcomeEmail(to: string, username: string, tempPassword: string): Promise<void> {
    await sendMail({
        to,
        subject: "Your FreshFades account",
        html: welcomeEmailHtml(username, tempPassword),
    })
}

export async function sendPasswordWasResetEmail(to: string, username: string, tempPassword: string): Promise<void> {
    await sendMail({
        to,
        subject: "Your FreshFades password was reset",
        html: passwordWasResetEmailHtml(username, tempPassword),
    })
}
