import nodemailer from "nodemailer"
import { env } from "../config/env"
import { accountInviteEmailHtml, passwordResetEmailHtml, passwordSetEmailHtml } from "./email-templates"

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
 * Sends an email via (in order of preference): Resend in production, generic SMTP
 * (SMTP_HOST/USER/PASS, e.g. Gmail) in any environment, Mailtrap SMTP when configured, or nodemailer's jsonTransport in dev so flows never crash without credentials.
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

    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
        const port = env.SMTP_PORT ?? 465
        const transport = nodemailer.createTransport({
            host: env.SMTP_HOST,
            port,
            secure: env.SMTP_SECURE ?? port === 465,
            auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
        })
        await transport.sendMail({ from: env.MAIL_FROM, to, subject, html, text: plainText })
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

export async function sendAccountInviteEmail(to: string, username: string, inviteUrl: string): Promise<void> {
    await sendMail({
        to,
        subject: "Set up your FreshFades account",
        html: accountInviteEmailHtml(username, inviteUrl),
    })
}

export async function sendPasswordSetEmail(to: string, username: string): Promise<void> {
    await sendMail({
        to,
        subject: "Your FreshFades password was set",
        html: passwordSetEmailHtml(username),
    })
}
