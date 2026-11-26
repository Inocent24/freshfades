import os
import unittest
from datetime import date
from unittest import mock

# app.db refuses to import without a database URL; nothing here connects, the fetches are patched.
os.environ.setdefault("DATABASE_URL", "postgresql://localhost:5432/unused_for_tests")

from app import main  # noqa: E402


def fake_result(days: int = 90) -> dict:
    points = [
        {"date": f"2026-01-{i + 1:02d}", "revenue": i, "haircut_revenue_forecast": i, "cosmetics_revenue_forecast": 0}
        for i in range(days)
    ]
    return {"model": "naive", "forecast": points}


class ForecastEndpointTests(unittest.TestCase):
    def setUp(self):
        main._cache.clear()
        main._key_locks.clear()
        self.client = main.app.test_client()
        patches = [
            mock.patch.object(main, "fetch_daily_split", return_value=[]),
            mock.patch.object(main, "fetch_branch_days", return_value={}),
            mock.patch.object(main, "build_daily_table", return_value=None),
            mock.patch.object(main, "today_local", return_value=date(2026, 1, 1)),
        ]
        for patch in patches:
            patch.start()
            self.addCleanup(patch.stop)

    def test_failure_returns_a_fixed_message_without_internals(self):
        boom = RuntimeError("connection to server at 10.0.0.5 failed: password authentication failed")
        with mock.patch.object(main, "revenue_forecast", side_effect=boom), self.assertLogs(main.app.logger, "ERROR"):
            response = self.client.get("/forecast/mulanje")
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.get_json(), {"error": "Forecast failed"})

    def test_fits_once_for_the_maximum_horizon_and_slices_per_request(self):
        with mock.patch.object(main, "revenue_forecast", return_value=fake_result()) as fit:
            seven = self.client.get("/forecast/mulanje").get_json()
            thirty = self.client.get("/forecast/mulanje?horizon=30").get_json()
            one = self.client.get("/forecast/mulanje?horizon=1").get_json()
        fit.assert_called_once_with(None, 90)
        self.assertEqual(len(seven["forecast"]), 7)
        self.assertEqual(len(thirty["forecast"]), 30)
        self.assertEqual(len(one["forecast"]), 1)
        self.assertEqual(seven["forecast"], thirty["forecast"][:7])
        self.assertEqual(seven["branchId"], "mulanje")

    def test_cache_is_per_branch_and_per_local_day(self):
        with mock.patch.object(main, "revenue_forecast", return_value=fake_result()) as fit:
            self.client.get("/forecast/mulanje")
            self.client.get("/forecast/salima-town")
            self.assertEqual(fit.call_count, 2)
            with mock.patch.object(main, "today_local", return_value=date(2026, 1, 2)):
                self.client.get("/forecast/mulanje")
            self.assertEqual(fit.call_count, 3)

    def test_validation_errors(self):
        self.assertEqual(self.client.get("/forecast/nowhere").status_code, 404)
        self.assertEqual(self.client.get("/forecast/mulanje?horizon=abc").status_code, 400)
        self.assertEqual(self.client.get("/forecast/mulanje?horizon=91").status_code, 400)
        self.assertEqual(self.client.get("/forecast/mulanje?horizon=0").status_code, 400)


class ForecastTokenTests(unittest.TestCase):
    def setUp(self):
        main._cache.clear()
        self.client = main.app.test_client()
        patches = [
            mock.patch.object(main, "fetch_daily_split", return_value=[]),
            mock.patch.object(main, "fetch_branch_days", return_value={}),
            mock.patch.object(main, "build_daily_table", return_value=None),
            mock.patch.object(main, "revenue_forecast", return_value=fake_result()),
            mock.patch.object(main, "today_local", return_value=date(2026, 1, 1)),
        ]
        for patch in patches:
            patch.start()
            self.addCleanup(patch.stop)

    def test_no_token_configured_leaves_routes_open(self):
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("FORECAST_TOKEN", None)
            self.assertEqual(self.client.get("/forecast/mulanje").status_code, 200)

    def test_token_required_when_configured(self):
        with mock.patch.dict(os.environ, {"FORECAST_TOKEN": "s3cret"}):
            missing = self.client.get("/forecast/mulanje")
            wrong = self.client.get("/forecast/mulanje", headers={"X-Forecast-Token": "nope"})
            right = self.client.get("/forecast/mulanje", headers={"X-Forecast-Token": "s3cret"})
        self.assertEqual(missing.status_code, 401)
        self.assertEqual(missing.get_json(), {"error": "Unauthorized"})
        self.assertEqual(wrong.status_code, 401)
        self.assertEqual(right.status_code, 200)

    def test_health_is_exempt(self):
        with mock.patch.dict(os.environ, {"FORECAST_TOKEN": "s3cret"}):
            self.assertEqual(self.client.get("/health").status_code, 200)


class ConfigTests(unittest.TestCase):
    def test_payday_window_falls_back_on_a_bad_value(self):
        from app.config import _parse_window_days

        self.assertEqual(_parse_window_days("3"), 3)
        self.assertEqual(_parse_window_days("abc"), 2)
        self.assertEqual(_parse_window_days(""), 2)
        self.assertEqual(_parse_window_days("-4"), 2)

    def test_port_prefers_forecast_port_then_port_then_5001(self):
        import importlib

        from app import config

        def port_with(env: dict) -> int:
            with mock.patch.dict(os.environ, env, clear=False):
                for key in ("FORECAST_PORT", "PORT"):
                    if key not in env:
                        os.environ.pop(key, None)
                with mock.patch("dotenv.load_dotenv"):  # ignore a developer's local .env
                    return importlib.reload(config).PORT

        try:
            self.assertEqual(port_with({"FORECAST_PORT": "6001", "PORT": "10000"}), 6001)
            self.assertEqual(port_with({"PORT": "10000"}), 10000)
            self.assertEqual(port_with({}), 5001)
        finally:
            importlib.reload(config)

    def test_missing_database_url_is_a_clear_error(self):
        from app import config

        with mock.patch.object(config, "DATABASE_URL", None):
            with self.assertRaisesRegex(RuntimeError, "DATABASE_URL is not set"):
                config.require_database_url()


if __name__ == "__main__":
    unittest.main()
