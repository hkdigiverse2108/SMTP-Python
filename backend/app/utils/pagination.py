from typing import Type, List, Optional, Any
from beanie import Document
from app.schemas.schemas import PaginatedResponse
import math

async def get_paginated_list(
    model: Type[Document],
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    search_fields: List[str] = [],
    query_filter: Optional[Any] = None,
    all_records: bool = False
) -> dict:
    # Build filter
    filters = [model.isActive == True]
    if query_filter is not None:
        filters.append(query_filter)

    # Search filter
    if search and search_fields:
        search_filters = []
        for field in search_fields:
            # We can use regex search on strings
            # In Beanie: {"field": {"$regex": search, "$options": "i"}}
            # Or use standard python syntax: getattr(model, field).match(f"(?i){search}")
            attr = getattr(model, field, None)
            if attr:
                from beanie.operators import RegEx
                search_filters.append(RegEx(attr, search, options="i"))
        
        # Combine search filters using Or if multiple
        if search_filters:
            from beanie.operators import Or
            filters.append(Or(*search_filters))

    # Compile initial query
    if len(filters) > 1:
        from beanie.operators import And
        find_query = model.find(And(*filters))
    else:
        find_query = model.find(filters[0])

    total = await find_query.count()

    if all_records:
        data = await find_query.to_list()
        return {
            "success": True,
            "data": data,
            "total": total
        }

    # Apply pagination
    skip = (page - 1) * limit
    data = await find_query.skip(skip).limit(limit).to_list()

    total_pages = math.ceil(total / limit) if limit > 0 else 0

    return {
        "success": True,
        "data": {
            "data": data,
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": total_pages,
            "hasNext": page < total_pages,
            "hasPrev": page > 1
        }
    }
