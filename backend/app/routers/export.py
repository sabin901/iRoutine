from fastapi import APIRouter, Depends, Request, HTTPException
from fastapi.responses import StreamingResponse
from datetime import datetime, timedelta, timezone
from io import StringIO
import csv
from app.core.auth import get_current_user
from app.core.database import supabase
from slowapi import Limiter
from slowapi.util import get_remote_address

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)


def utc_now() -> datetime:
    """Return a timezone-aware UTC timestamp for export date windows."""
    return datetime.now(timezone.utc)


@router.get("/export")
@limiter.limit("30/minute")  # Stricter limit for export (can be resource-intensive)
async def export_data(
    request: Request,
    user_id: str = Depends(get_current_user),
):
    """Export user data as CSV. Rate limited to 30 requests per minute."""
    try:
        # Get all activities and interruptions
        end_date = utc_now()
        start_date = end_date - timedelta(days=365)  # Last year

        def all_rows(table, timestamp):
            rows = []
            offset = 0
            while True:
                page = (
                    supabase.table(table)
                    .select("*")
                    .eq("user_id", user_id)
                    .gte(timestamp, start_date.isoformat())
                    .order(timestamp)
                    .order("id")
                    .range(offset, offset + 499)
                    .execute()
                ).data or []
                if not page:
                    return rows
                rows.extend(page)
                offset += len(page)

        activities = all_rows("activities", "start_time")
        interruptions = all_rows("interruptions", "time")

        # Create CSV
        output = StringIO()
        writer = csv.writer(output)

        def write_row(values):
            # Spreadsheet programs interpret leading formula markers, even in quoted CSV.
            writer.writerow(
                [
                    (
                        ("'" + value)
                        if isinstance(value, str)
                        and value.lstrip().startswith(("=", "+", "-", "@"))
                        else value
                    )
                    for value in values
                ]
            )

        # Write activities
        write_row(
            ["Type", "Category/Type", "Start Time", "End Time", "Note", "Timezone"]
        )
        for activity in activities:
            write_row(
                [
                    "Activity",
                    activity["category"],
                    activity["start_time"],
                    activity["end_time"],
                    activity.get("note") or "",
                    "UTC",  # All times in UTC
                ]
            )

        # Write interruptions
        for interruption in interruptions:
            write_row(
                [
                    "Interruption",
                    interruption["type"],
                    interruption["time"],
                    interruption.get("end_time") or "",
                    interruption.get("note") or "",
                    "UTC",  # All times in UTC
                ]
            )

        output.seek(0)

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": f'attachment; filename="routine-export-{utc_now().strftime("%Y%m%d")}.csv"'
            },
        )
    except Exception as e:
        raise HTTPException(
            status_code=500, detail="An error occurred while exporting data"
        )
