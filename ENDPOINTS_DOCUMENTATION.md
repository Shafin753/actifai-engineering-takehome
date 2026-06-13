# API Endpoints Documentation

## Overview

I've built a comprehensive analytics and reporting API for the Actifai dashboard that tracks user and group sales performance. The API provides endpoints for retrieving revenue metrics, time series data, and performance rankings.

---

## Core Features Implemented

### 1. **User Management Endpoints**

- **GET /users** - List all users with their group memberships
  - Returns: All users with their id, name, role, and array of group_ids

- **GET /users/:userId** - Get specific user details
  - Returns: User info with full group information

### 2. **Group Management Endpoints**

- **GET /groups** - List all groups with member counts
  - Returns: All groups with member_count

- **GET /groups/:groupId** - Get specific group details
  - Returns: Group info with user names and IDs

### 3. **User Sales Metrics** ⭐ (Primary Requirement)

- **GET /users/:userId/metrics** - Get revenue metrics for a user
  - Query Parameters:
    - `month` (required) - Month number (1-12)
    - `year` (required) - Year (e.g., 2021)
  - Returns:
    - `sale_count` - Number of sales in the period
    - `total_revenue` - Sum of all sales
    - `avg_revenue` - Average sale amount
    - `min_sale` / `max_sale` - Revenue range
  - Example: `GET /users/1/metrics?month=7&year=2021`

- **GET /users/:userId/sales** - Get all sales for a user
  - Query Parameters (optional):
    - `month` - Filter by month
    - `year` - Filter by year
  - Returns: Array of sales with id, user_id, name, amount, date

### 4. **Group Sales Metrics** ⭐ (Primary Requirement)

- **GET /groups/:groupId/metrics** - Get revenue metrics for a group
  - Query Parameters:
    - `month` (required) - Month number (1-12)
    - `year` (required) - Year
  - Returns:
    - `sale_count` - Total sales by group members
    - `member_count` - Number of active members
    - `total_revenue` - Sum of all member sales
    - `avg_revenue` - Average sale amount
    - `min_sale` / `max_sale` - Revenue range
  - Example: `GET /groups/1/metrics?month=7&year=2021`

- **GET /groups/:groupId/sales** - Get all sales for a group
  - Query Parameters (optional):
    - `month` - Filter by month
    - `year` - Filter by year
  - Returns: Array of sales by all members in the group

### 5. **Time Series Endpoints** ⭐ (Primary Requirement)

- **GET /sales/timeseries** - Get time series data with flexible granularity
  - Query Parameters (required):
    - `type` - "user" or "group"
    - `id` - user_id or group_id
    - `year` - Year to query
  - Query Parameters (optional):
    - `granularity` - "day", "week", or "month" (default: "day")
  - Returns: Array of time buckets with:
    - `time_period` - The time window (YYYY-MM-DD, week start, or YYYY-MM)
    - `sale_count` - Sales in that period
    - `total_revenue` - Total revenue in period
    - `avg_revenue` - Average sale amount
    - `min_sale` / `max_sale` - Revenue range
  - Examples:
    - `GET /sales/timeseries?type=user&id=1&granularity=month&year=2021`
    - `GET /sales/timeseries?type=group&id=2&granularity=day&year=2021`

### 6. **Dashboard Summary Endpoints**

- **GET /dashboard/summary** - Get overall statistics
  - Query Parameters (optional):
    - `month` - Filter to specific month
    - `year` - Filter to specific year
  - Returns:
    - `total_users` - Total users in system
    - `users_with_sales` - Users who made sales in period
    - `total_revenue` - Total revenue
    - `avg_sale_amount` - Average sale
    - `total_groups` - Total groups
    - `total_group_members` - Total group memberships
    - `period` - Time period queried

- **GET /dashboard/top-performers** - Get top performing users or groups
  - Query Parameters:
    - `type` - "user" or "group"
    - `limit` - Number of results (default: 10)
    - `month` (optional) - Filter by month
    - `year` (optional) - Filter by year
  - Returns: Array of top performers sorted by total_revenue
    - Each entry shows: id, name, sale_count, total_revenue, avg_revenue
    - For groups: also includes member_count

### 7. **General Sales Endpoint**

- **GET /sales** - Get all sales with optional filtering
  - Query Parameters (optional):
    - `userId` - Filter by user
    - `month` - Filter by month
    - `year` - Filter by year
    - `limit` - Pagination limit (default: 100)
    - `offset` - Pagination offset
  - Returns: Array of sales with user details

---

## Data Insights & Additional Metrics

Beyond the stated requirements, I've added valuable metrics for the dashboard:

1. **Sales Count** - Number of transactions (helps identify activity trends)
2. **Revenue Range (Min/Max)** - Identifies best and worst performing sales
3. **Average Revenue per Sale** - Shows efficiency/productivity
4. **Member Count** - For groups, shows how many active sellers contributed
5. **Multiple Time Granularities** - Supports day, week, and month level analysis
6. **Top Performers Ranking** - Quickly identifies high performers

---

## Query Examples

### Get all sales for User 1 in July 2021

```
GET /users/1/sales?month=7&year=2021
```

### Get metrics for Group 2 in September 2021

```
GET /groups/2/metrics?month=9&year=2021
```

### Get daily time series for User 5's sales in 2021

```
GET /sales/timeseries?type=user&id=5&granularity=day&year=2021
```

### Get weekly time series for Group 1's sales in 2021

```
GET /sales/timeseries?type=group&id=1&granularity=week&year=2021
```

### Get top 5 users for a specific month

```
GET /dashboard/top-performers?type=user&limit=5&month=11&year=2021
```

### Get dashboard summary for July 2021

```
GET /dashboard/summary?month=7&year=2021
```

---

## Database Schema

The API queries against these tables:

- **users** (id, name, role)
- **groups** (id, name)
- **user_groups** (user_id, group_id) - Many-to-many relationship
- **sales** (id, user_id, amount, date)

All sales data in the seeded database is from 2021.

---

## Technical Implementation

### Features

✅ PostgreSQL queries with proper date filtering
✅ Aggregate functions for revenue calculations (SUM, AVG, COUNT)
✅ Support for multiple time granularities (day, week, month)
✅ Flexible query parameters for frontend customization
✅ Error handling with appropriate HTTP status codes
✅ Pagination support for large datasets

### Query Optimization

- Uses PostgreSQL aggregate functions for efficient calculations
- Filters at the database level before aggregation
- Supports LEFT JOINs to include users/groups even without sales

---

## Running the Application

1. Ensure Docker is installed and running
2. Run `docker compose up` from the project root
3. API server runs on `http://localhost:3000`
4. All endpoints are ready for consumption by the frontend dashboard

The database is automatically seeded with sample data on first run.
