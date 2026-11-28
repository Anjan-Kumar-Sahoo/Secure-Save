# Secure Save - API Documentation & Specifications

All API responses follow the standard JSON envelope defined in `@secure-save/shared-types`:

```typescript
interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  code?: string;
}
```

---

## Base URLs

- **Production API:** `https://secure-save-blue.vercel.app/api`
- **Development API:** `http://localhost:3000/api`

---

## Authentication Endpoints (`/api/auth`)

### 1. Account Lookup
- **Route:** `POST /api/auth/session/lookup`
- **Purpose:** Verifies whether an email address already has a registered vault.
- **Request Body:**
  ```json
  { "email": "user@example.com" }
  ```
- **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Account status retrieved",
    "data": {
      "exists": true,
      "isRegistered": true,
      "emailVerified": true
    }
  }
  ```

### 2. Request OTP
- **Route:** `POST /api/auth/otp/send`
- **Purpose:** Dispatches a 6-digit numeric OTP via email. Rate-limited to enforce a 60-second resend cooldown.
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "type": "registration" // or "pin_reset"
  }
  ```

### 3. Verify OTP
- **Route:** `POST /api/auth/otp/verify`
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "otp": "123456",
    "type": "registration"
  }
  ```

### 4. Setup PIN
- **Route:** `POST /api/auth/pin/setup`
- **Purpose:** Completes initial user registration by setting a 6-digit PIN.
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "pin": "123456"
  }
  ```

### 5. Login with PIN
- **Route:** `POST /api/auth/session/login`
- **Purpose:** Authenticates user and returns a signed session JWT.
- **Request Body:**
  ```json
  {
    "email": "user@example.com",
    "pin": "123456"
  }
  ```
- **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": { "id": "67...", "email": "user@example.com" },
      "token": "eyJhbGciOiJIUzI1NiIsIn..."
    }
  }
  ```

---

## Vault Endpoints (Protected by `Authorization: Bearer <token>`)

### Passwords (`/api/passwords`)
- `GET /api/passwords` - List all encrypted password records.
- `POST /api/passwords` - Create encrypted password item `{ encryptedPayload, encryptionVersion }`.
- `PUT /api/passwords/:id` - Update encrypted password item.
- `DELETE /api/passwords/:id` - Delete password item.

### Payment Cards (`/api/cards`)
- `GET /api/cards` - List all encrypted credit/debit card records.
- `POST /api/cards` - Create card item `{ title, encryptedPayload, encryptionVersion }`.
- `PUT /api/cards/:id` - Update card item.
- `DELETE /api/cards/:id` - Delete card item.

### Bank Accounts (`/api/banks`)
- `GET /api/banks` - List all encrypted bank records.
- `POST /api/banks` - Create bank item `{ encryptedPayload, linkedCardIds, encryptionVersion }`.
- `PUT /api/banks/:id` - Update bank item.
- `DELETE /api/banks/:id` - Delete bank item.

### Collections & Items (`/api/collections`)
- `GET /api/collections` - List all user collections.
- `POST /api/collections` - Create collection `{ title, description }`.
- `GET /api/collections/:id` - Get collection details (returns 404 if not found or unauthorized).
- `PUT /api/collections/:id` - Update collection title or description.
- `DELETE /api/collections/:id` - Delete collection and all nested items via cascade.
- `GET /api/collections/:collectionId/items` - List encrypted items in a collection (validates parent collection ownership; returns 404 if not owned).
- `POST /api/collections/:collectionId/items` - Create encrypted item `{ title, itemType, encryptedPayload, encryptionVersion }` (validates parent collection ownership; returns 404 if not owned).
- `GET /api/collections/items/:id` - Retrieve single encrypted collection item.
- `PUT /api/collections/items/:id` - Update single encrypted collection item.
- `DELETE /api/collections/items/:id` - Delete item from collection.

---

## Security & Error Model

### HTTP Error Codes
All private vault endpoints enforce authenticated token ownership (`{ _id: id, userId: req.userId }`). If a resource does not exist or belongs to another user:
- The API responds with `HTTP 404 Not Found` and `{ "success": false, "code": "NOT_FOUND", "message": "<Resource> not found" }` rather than leaking internal details or returning 500.
- Unauthenticated requests respond with `HTTP 401 Unauthorized`.
- Disallowed cross-origin requests are rejected by the CORS layer.

### Critical Environment Variables
- `JWT_SECRET`: Mandatory minimum 32-character secret string. The server refuses to start in production if missing or set to an insecure default.
- `CORS_ORIGIN`: Comma-separated list of additional trusted origins allowed to communicate with the API. Default allowlist includes official WebApp domains and native Capacitor origins.
