import asyncio
import json
from typing import Any, Dict, Set
from fastapi import WebSocket


class ConnectionManager:
    """Manages WebSocket connections per user_id as well as live Admin Panel observers."""

    def __init__(self) -> None:
        self.user_sockets: Dict[str, Set[WebSocket]] = {}
        self.admin_sockets: Set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect_user(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self.user_sockets.setdefault(user_id, set()).add(websocket)

    async def disconnect_user(self, user_id: str, websocket: WebSocket) -> None:
        async with self._lock:
            sockets = self.user_sockets.get(user_id)
            if sockets and websocket in sockets:
                sockets.remove(websocket)
                if not sockets:
                    self.user_sockets.pop(user_id, None)

    async def connect_admin(self, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self.admin_sockets.add(websocket)

    async def disconnect_admin(self, websocket: WebSocket) -> None:
        async with self._lock:
            self.admin_sockets.discard(websocket)

    async def send_to_user(self, user_id: str, payload: Dict[str, Any]) -> None:
        text = json.dumps(payload, default=str)
        async with self._lock:
            sockets = list(self.user_sockets.get(user_id, set()))
        stale = []
        for ws in sockets:
            try:
                await ws.send_text(text)
            except Exception:
                stale.append(ws)
        for ws in stale:
            await self.disconnect_user(user_id, ws)

    async def broadcast_admin(self, payload: Dict[str, Any]) -> None:
        text = json.dumps(payload, default=str)
        async with self._lock:
            sockets = list(self.admin_sockets)
        stale = []
        for ws in sockets:
            try:
                await ws.send_text(text)
            except Exception:
                stale.append(ws)
        for ws in stale:
            await self.disconnect_admin(ws)

    async def emit_event(self, user_ids: list[str], event_type: str, data: Dict[str, Any]) -> None:
        payload = {"type": event_type, "data": data}
        for uid in set(user_ids):
            await self.send_to_user(str(uid), payload)
        await self.broadcast_admin(payload)


ws_manager = ConnectionManager()
