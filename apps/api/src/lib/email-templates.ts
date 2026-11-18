import { env } from "../config/env"

const GOLD = "#c9a84c"

/** Escapes a value for safe use in HTML text and double-quoted attributes. */
export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
}

function shell(heading: string, bodyHtml: string): string {
    return `
        <div style="background:#f4f4f4;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
            <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5;">
                <div style="background:#111111;padding:24px 32px;">
                    <span style="color:${GOLD};font-size:20px;font-weight:bold;letter-spacing:1px;">FreshFades</span>
                </div>
                <div style="padding:32px;">
                    <h1 style="margin:0 0 16px;font-size:18px;color:#111111;">${escapeHtml(heading)}</h1>
                    ${bodyHtml}
                </div>
                <div style="padding:16px 32px;border-top:1px solid #eeeeee;">
                    <p style="margin:0;font-size:11px;color:#999999;">FreshFades — Grooming, engineered.</p>
                </div>
            </div>
        </div>
    `
}

function button(url: string, label: string): string {
    return `
        <a href="${escapeHtml(url)}" style="display:inline-block;background:${GOLD};color:#111111;text-decoration:none;font-weight:bold;font-size:13px;padding:12px 24px;border-radius:8px;margin:16px 0;">
            ${escapeHtml(label)}
        </a>
    `
}

export function passwordResetEmailHtml(resetUrl: string): string {
    return shell(
        "Reset your password",
        `
            <p style="margin:0 0 12px;font-size:14px;color:#333333;line-height:1.6;">
                We received a request to reset your FreshFades password. Click the button below to choose a new one.
            </p>
            ${button(resetUrl, "RESET PASSWORD")}
            <p style="margin:16px 0 0;font-size:12px;color:#666666;word-break:break-all;">
                Or paste this link into your browser: ${escapeHtml(resetUrl)}
            </p>
            <p style="margin:16px 0 0;font-size:12px;color:#999999;">This link expires in 1 hour.</p>
            <p style="margin:8px 0 0;font-size:12px;color:#999999;">
                If you didn't request this, you can safely ignore this email.
            </p>
        `,
    )
}

export function welcomeEmailHtml(username: string, tempPassword: string): string {
    const loginUrl = `${env.WEB_URL}/#/login`
    return shell(
        "Your FreshFades account",
        `
            <p style="margin:0 0 12px;font-size:14px;color:#333333;line-height:1.6;">
                An account has been created for you on the FreshFades staff dashboard.
            </p>
            <p style="margin:0 0 4px;font-size:12px;color:#666666;">USERNAME</p>
            <p style="margin:0 0 12px;font-size:15px;font-weight:bold;color:#111111;font-family:monospace;">${escapeHtml(username)}</p>
            <p style="margin:0 0 4px;font-size:12px;color:#666666;">TEMPORARY PASSWORD</p>
            <p style="margin:0 0 12px;font-size:15px;font-weight:bold;color:#111111;font-family:monospace;">${escapeHtml(tempPassword)}</p>
            <p style="margin:12px 0 0;font-size:13px;color:#333333;line-height:1.6;">
                You'll be asked to set a new password the first time you sign in.
            </p>
            ${button(loginUrl, "SIGN IN")}
        `,
    )
}

export function passwordWasResetEmailHtml(username: string, tempPassword: string): string {
    const loginUrl = `${env.WEB_URL}/#/login`
    return shell(
        "Your FreshFades password was reset",
        `
            <p style="margin:0 0 12px;font-size:14px;color:#333333;line-height:1.6;">
                An owner has reset the password on your FreshFades account.
            </p>
            <p style="margin:0 0 4px;font-size:12px;color:#666666;">USERNAME</p>
            <p style="margin:0 0 12px;font-size:15px;font-weight:bold;color:#111111;font-family:monospace;">${escapeHtml(username)}</p>
            <p style="margin:0 0 4px;font-size:12px;color:#666666;">NEW TEMPORARY PASSWORD</p>
            <p style="margin:0 0 12px;font-size:15px;font-weight:bold;color:#111111;font-family:monospace;">${escapeHtml(tempPassword)}</p>
            <p style="margin:12px 0 0;font-size:13px;color:#333333;line-height:1.6;">
                You'll be asked to set a new password the next time you sign in.
            </p>
            ${button(loginUrl, "SIGN IN")}
        `,
    )
}
