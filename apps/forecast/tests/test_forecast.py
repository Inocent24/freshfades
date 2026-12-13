import unittest
from unittest import mock
from datetime import date, timedelta

from app.features import build_daily_table
from app.forecast import closed_weekdays, revenue_forecast, weekday_avg_predict

# Monday 2026-09-07 .. Sunday 2026-11-01 (8 weeks); "today" is Monday 2026-11-02.
START = date(2026, 9, 7)
TODAY = date(2026, 11, 2)


def trading_table(closed_sundays: bool = True, open_first_sunday: bool = False):
    days = [START + timedelta(days=i) for i in range((TODAY - START).days)]
    first_sunday = START + timedelta(days=6)
    sales = [(d, 10000 + 1000 * d.weekday(), 2000) for d in days if d.weekday() != 6 or d == first_sunday]
    sundays = [d for d in days if d.weekday() == 6 and not (open_first_sunday and d == first_sunday)]
    status = {d: "closed" for d in sundays} if closed_sundays else {}
    return build_daily_table(sales, status, today=TODAY)


class ClosedWeekdayTests(unittest.TestCase):
    def test_a_never_trading_closed_weekday_is_detected(self):
        self.assertEqual(closed_weekdays(trading_table()), {6})
        # Sundays without a closed record are just missing data.
        self.assertEqual(closed_weekdays(trading_table(closed_sundays=False)), set())
        # A Sunday that traded at least once is not "closed".
        self.assertEqual(closed_weekdays(trading_table(open_first_sunday=True)), set())

    def test_weekday_average_forecasts_zero_for_a_closed_weekday(self):
        table = trading_table()
        sunday, monday = date(2026, 11, 8), date(2026, 11, 9)
        prediction = weekday_avg_predict(table, [sunday, monday])
        self.assertEqual(prediction[sunday], (0.0, 0.0))
        self.assertEqual(prediction[monday], (10000.0, 2000.0))

    def test_an_unrecorded_weekday_still_falls_back_to_the_overall_mean(self):
        table = trading_table(closed_sundays=False)
        prediction = weekday_avg_predict(table, [date(2026, 11, 8)])
        self.assertGreater(prediction[date(2026, 11, 8)][0], 0)

    def test_revenue_forecast_weekday_path_zeroes_closed_days(self):
        result = revenue_forecast(trading_table(), 7, today=TODAY)
        self.assertEqual(result["model"], "weekday_avg")
        by_date = {p["date"]: p for p in result["forecast"]}
        sunday = by_date["2026-11-08"]
        self.assertEqual((sunday["revenue"], sunday["haircut_revenue_forecast"], sunday["cosmetics_revenue_forecast"]), (0, 0, 0))
        self.assertGreater(by_date["2026-11-03"]["revenue"], 0)

    def test_xgboost_output_is_zeroed_for_a_closed_weekday(self):
        def fake_xgboost(_table, dates):
            return {d: (5000.0, 1000.0) for d in dates}

        with mock.patch("app.forecast.choose_model", return_value="xgboost"), mock.patch(
            "app.forecast.xgboost_predict", side_effect=fake_xgboost
        ):
            result = revenue_forecast(trading_table(), 7, today=TODAY)
        by_date = {p["date"]: p["revenue"] for p in result["forecast"]}
        self.assertEqual(by_date["2026-11-08"], 0)
        self.assertEqual(by_date["2026-11-03"], 6000)

    def test_horizon_slicing_keeps_the_leading_days_identical(self):
        full = revenue_forecast(trading_table(), 90, today=TODAY)["forecast"]
        short = revenue_forecast(trading_table(), 7, today=TODAY)["forecast"]
        self.assertEqual(len(full), 90)
        self.assertEqual(full[:7], short)


if __name__ == "__main__":
    unittest.main()
