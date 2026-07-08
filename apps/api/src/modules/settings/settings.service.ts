import { pool } from "../../config/db"

export interface BranchSettings {
    branchId: string
    dailyRevenueTarget: number | null
    updatedBy: string | null
    updatedAt: string | null
}

interface BranchSettingsRow {
    branch_id: string
    daily_revenue_target: number | null
    updated_by: string | null
    updated_at: string
}

function toBranchSettings(row: BranchSettingsRow): BranchSettings {
    return {
        branchId: row.branch_id,
        dailyRevenueTarget: row.daily_revenue_target,
        updatedBy: row.updated_by,
        updatedAt: row.updated_at,
    }
}

/** Returns a default (null target) shape if no row exists yet for this branch. */
export async function getBranchSettings(branchId: string): Promise<BranchSettings> {
    const result = await pool.query<BranchSettingsRow>("SELECT * FROM branch_settings WHERE branch_id = $1", [branchId])
    const row = result.rows[0]
    if (!row) return { branchId, dailyRevenueTarget: null, updatedBy: null, updatedAt: null }
    return toBranchSettings(row)
}

export async function upsertBranchSettings(
    branchId: string,
    dailyRevenueTarget: number | null,
    updatedBy: string,
): Promise<BranchSettings> {
    const result = await pool.query<BranchSettingsRow>(
        `INSERT INTO branch_settings (branch_id, daily_revenue_target, updated_by, updated_at)
         VALUES ($1, $2, $3, now())
         ON CONFLICT (branch_id) DO UPDATE SET daily_revenue_target = $2, updated_by = $3, updated_at = now()
         RETURNING *`,
        [branchId, dailyRevenueTarget, updatedBy],
    )
    return toBranchSettings(result.rows[0])
}
