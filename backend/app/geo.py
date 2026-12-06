import math
import random
from typing import Tuple

EARTH_RADIUS_METERS = 6_371_000.0


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Compute great-circle distance in meters between two WGS84 points."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)

    a = (
        math.sin(dphi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return EARTH_RADIUS_METERS * c


def random_point_nearby(
    lat: float,
    lng: float,
    min_meters: float = 15.0,
    max_meters: float = 92.0,
) -> Tuple[float, float, float]:
    """Generate a random coordinate within [min_meters, max_meters] of (lat, lng)."""
    distance = random.uniform(min_meters, max_meters)
    bearing = random.uniform(0.0, 2.0 * math.pi)

    delta_lat = (distance * math.cos(bearing)) / EARTH_RADIUS_METERS
    delta_lng = (distance * math.sin(bearing)) / (
        EARTH_RADIUS_METERS * max(0.1, math.cos(math.radians(lat)))
    )

    new_lat = lat + math.degrees(delta_lat)
    new_lng = lng + math.degrees(delta_lng)
    actual = haversine_meters(lat, lng, new_lat, new_lng)
    return round(new_lat, 6), round(new_lng, 6), round(actual, 1)
