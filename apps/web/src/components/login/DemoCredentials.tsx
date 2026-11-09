import { cn } from "@/lib/utils"
import { DEMO_ACCOUNTS, type DemoAccount } from "@/constants/demo-accounts"

interface DemoCredentialsProps {
    onSelect: (account: DemoAccount) => void
    disabled?: boolean
}

/** Dev-only quick sign-in buttons; loaded lazily so production bundles never contain the demo logins. */
export function DemoCredentials({ onSelect, disabled }: DemoCredentialsProps) {
    return (
        <div className="mt-8 border-t border-border/80 pt-6">
            <p className="mb-3.5 text-xs font-medium text-muted-foreground">
                Demo credentials
            </p>
            <div className="flex flex-col gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                    <button
                        key={account.user}
                        disabled={disabled}
                        onClick={() => onSelect(account)}
                        className="neu-btn flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left"
                    >
                        <div>
                            <p className="text-xs font-semibold text-foreground">{account.label}</p>
                            <p className="mt-px text-[11px] text-muted-foreground">
                                {account.user} / {account.pass}
                            </p>
                        </div>
                        <span
                            className={cn(
                                "rounded-md px-2 py-[3px] text-[11px] font-bold",
                                account.role === "OWNER"
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-accent text-accent-foreground",
                            )}
                        >
                            {account.role === "OWNER" ? "Owner" : "Manager"}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    )
}
