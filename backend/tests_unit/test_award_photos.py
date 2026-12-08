"""Isolated photo API tests; no database or production credentials required.

Run from backend: python -m unittest discover -s tests_unit -v
"""
import base64
import importlib.util
from pathlib import Path
from datetime import date, datetime, timezone
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, patch
import uuid

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from app.core import auth
from app.core.db import get_db
from app.models.award import Award
from app.models.employee import Employee, EmployeeStatus
from app.models.permission import Permission
from app.schemas.award import AwardCreate, AwardUpdate

spec = importlib.util.spec_from_file_location("award_photo_routes", Path(__file__).parents[1] / "app/api/routes/awards.py")
routes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(routes)
PHOTO = "data:image/jpeg;base64," + base64.b64encode(b"\xff\xd8\xfffixture").decode()


class AwardPhotoTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.allowed = {Permission.AWARDS_VIEW, Permission.AWARDS_MANAGE}
        self.account = SimpleNamespace(id=uuid.uuid4(), display_name="Test Admin", email="admin@example.test", role="admin")
        self.employee = SimpleNamespace(id="E1", name="Example Employee", office="PH Eastwood", status=EmployeeStatus.ACTIVE)
        self.award = None
        self.db = SimpleNamespace(commit=AsyncMock(), flush=AsyncMock(), refresh=AsyncMock())
        async def get(model, key):
            return self.employee if model is Employee else self.award
        async def execute(stmt):
            return SimpleNamespace(scalar_one_or_none=lambda: self.award.photo_data if self.award else None, scalars=lambda: SimpleNamespace(all=lambda: [self.award] if self.award else []))
        def add(award):
            award.id = uuid.uuid4()
            award.created_at = award.updated_at = datetime.now(timezone.utc)
            self.award = award
        self.db.get, self.db.execute, self.db.add = get, execute, add
        async def db_dependency():
            yield self.db
        async def account_dependency():
            return self.account
        async def permission(db, account, needed, **kwargs):
            return needed in self.allowed
        self.permission_patch = patch.object(auth, "has_permission", side_effect=permission)
        self.permission_patch.start()
        self.activity_patch = patch.object(routes, "record_activity", new=AsyncMock())
        self.activity_patch.start()
        self.app = FastAPI()
        self.app.include_router(routes.router)
        self.app.dependency_overrides[get_db] = db_dependency
        self.app.dependency_overrides[auth.require_account] = account_dependency
        self.client = AsyncClient(transport=ASGITransport(app=self.app), base_url="http://test")

    async def asyncTearDown(self):
        await self.client.aclose()
        self.permission_patch.stop()
        self.activity_patch.stop()

    async def create(self):
        response = await self.client.post("/awards", json={"employee_id": "E1", "title": "Great Work", "awarded_date": "2026-12-08", "photo_data": PHOTO})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()

    async def test_create_fetch_preserve_replace_remove_and_lightweight_list(self):
        created = await self.create()
        self.assertTrue(created["photo_updated_at"])
        self.assertNotIn("photo_data", created)
        path = f"/awards/{created['id']}"
        photo = await self.client.get(path + "/photo")
        self.assertEqual(photo.content, b"\xff\xd8\xfffixture")
        self.assertEqual(photo.headers["content-type"], "image/jpeg")
        self.assertIn("no-store", photo.headers["cache-control"])
        await self.client.patch(path, json={"description": "Updated text"})
        self.assertEqual(self.award.photo_data, PHOTO, "metadata-only edits must preserve the photo")
        replacement = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode()
        changed = await self.client.patch(path, json={"photo_data": replacement})
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(self.award.photo_data, replacement)
        listing = await self.client.get("/awards")
        self.assertNotIn("photo_data", listing.json()[0])
        self.assertNotIn("awards.photo_data", str(select(Award)))
        removed = await self.client.patch(path, json={"photo_data": None})
        self.assertIsNone(removed.json()["photo_updated_at"])
        self.assertIsNone(self.award.photo_data)
        self.assertEqual((await self.client.get(path + "/photo")).status_code, 404)

    async def test_permissions_apply_to_photos_and_edits(self):
        created = await self.create()
        self.allowed = {Permission.AWARDS_VIEW}
        path = f"/awards/{created['id']}"
        self.assertEqual((await self.client.get(path + "/photo")).status_code, 200)
        self.assertEqual((await self.client.patch(path, json={"photo_data": None})).status_code, 403)
        self.allowed = set()
        self.assertEqual((await self.client.get(path + "/photo")).status_code, 403)

    async def test_invalid_images_rejected_before_save(self):
        for value in ["https://example.test/image.jpg", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64,aGVsbG8=", "data:image/png;base64,!", "x" * 1_400_001]:
            response = await self.client.post("/awards", json={"employee_id": "E1", "title": "Great Work", "awarded_date": "2026-12-08", "photo_data": value})
            self.assertEqual(response.status_code, 422)
        self.assertIsNone(self.award)


if __name__ == "__main__":
    unittest.main()
