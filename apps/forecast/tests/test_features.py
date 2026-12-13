import unittest
from datetime import date

import numpy as np

from app.features import build_daily_table, is_payday_window, target_frame


class PaydayWindowTests(unittest.TestCase):
    def test_anchor_days_and_window(self):
        self.assertTrue(is_payday_window(date(2026, 10, 15), [1, 15, 25, "last"], 2))
        self.assertTrue(is_payday_window(date(2026, 10, 13), [1, 15, 25, "last"], 2))
        self.assertTrue(is_payday_window(date(2026, 10, 17), [1, 15, 25, "last"], 2))
        self.assertFalse(is_payday_window(date(2026, 10, 18), [1, 15, 25, "last"], 2))
        self.assertFalse(is_payday_window(date(2026, 10, 10), [1, 15, 25, "last"], 2))

    def test_last_day_of_month(self):
        self.assertTrue(is_payday_window(date(2026, 2, 28), ["last"], 0))  # non-leap February
        self.assertTrue(is_payday_window(date(2028, 2, 29), ["last"], 0))  # leap year
        self.assertFalse(is_payday_window(date(2026, 2, 27), ["last"], 0))
        self.assertTrue(is_payday_window(date(2026, 4, 30), ["last"], 0))

    def test_month_wrap(self):
        # 1 Nov is 1 day after Oct's "last"; 30 Oct is 2 days before the 1st.
        self.assertTrue(is_payday_window(date(2026, 11, 1), ["last"], 1))
        self.assertTrue(is_payday_window(date(2026, 10, 30), [1], 2))
        self.assertTrue(is_payday_window(date(2026, 12, 31), [1], 1))
        self.assertTrue(is_payday_window(date(2027, 1, 2), ["last"], 2))
        self.assertFalse(is_payday_window(date(2027, 1, 5), ["last"], 2))

    def test_anchor_clamped_in_short_month(self):
        self.assertTrue(is_payday_window(date(2026, 2, 28), [31], 0))


class DayRuleTests(unittest.TestCase):
    TODAY = date(2026, 10, 10)

    def row(self, table, day):
        return table[table["date"] == str(day)].iloc[0]

    def test_rules(self):
        rows = [(date(2026, 10, 1), 5000, 1000), (date(2026, 10, 5), 3000, 0)]
        status = {date(2026, 10, 2): "open", date(2026, 10, 3): "closed", date(2026, 10, 5): "open"}
        table = build_daily_table(rows, status, today=self.TODAY)

        sales_day = self.row(table, date(2026, 10, 1))  # no record + sales -> open
        self.assertFalse(sales_day["excluded"])
        self.assertEqual(sales_day["revenue"], 6000)

        open_empty = self.row(table, date(2026, 10, 2))  # open + no sales -> MK0
        self.assertFalse(open_empty["excluded"])
        self.assertEqual(open_empty["revenue"], 0)

        closed = self.row(table, date(2026, 10, 3))  # closed -> excluded
        self.assertTrue(closed["excluded"])
        self.assertTrue(np.isnan(closed["revenue"]))

        unknown = self.row(table, date(2026, 10, 4))  # no record, no sales -> excluded
        self.assertTrue(unknown["excluded"])
        self.assertTrue(np.isnan(unknown["revenue"]))

    def test_calendar_is_continuous_and_stops_yesterday(self):
        table = build_daily_table([(date(2026, 10, 1), 100, 0)], {}, today=self.TODAY)
        self.assertEqual(len(table), 9)  # 1 Oct .. 9 Oct
        self.assertEqual(table["date"].iloc[-1].date(), date(2026, 10, 9))

    def test_empty(self):
        self.assertEqual(len(build_daily_table([], {}, today=self.TODAY)), 0)

    def test_lags(self):
        rows = [(date(2026, 9, 1 + i), 1000 + i, 10 * i) for i in range(30)]
        status = {date(2026, 9, 5): "closed"}
        table = build_daily_table(rows, status, today=date(2026, 10, 5))
        frame = target_frame(table, "haircut_revenue")
        idx = table.index[table["date"] == "2026-09-10"][0]
        self.assertEqual(frame.loc[idx, "lag_7"], 1000 + 2)  # 3 Sep
        self.assertTrue(np.isnan(frame.loc[idx - 5 + 7, "lag_7"]))  # 12 Sep looks back to closed 5 Sep
        self.assertTrue(np.isnan(frame.loc[0, "lag_28"]))
        idx28 = table.index[table["date"] == "2026-09-29"][0]
        self.assertEqual(frame.loc[idx28, "lag_28"], 1000 + 0)


if __name__ == "__main__":
    unittest.main()
