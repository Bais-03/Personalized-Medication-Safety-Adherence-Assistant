# MediSync Authentication API – Postman Testing Guide

Base URL: `http://localhost:5000/api/auth`

> **Cookie & CSRF Note:**  
> `POST /register`, `POST /login`, and `POST /refresh` set two cookies:
> - `refreshToken` (`HttpOnly`, `SameSite`, `Path=/api/auth`)
> - `csrfToken` (readable cookie used for Double-Submit CSRF protection)
>
> For `POST /refresh` and `POST /logout`, Postman automatically sends cookies from its Cookie Jar, and you must copy the `csrfToken` value (from the response body `data.csrfToken` or Cookie Jar) into the `x-csrf-token` request header.

---

## 1. Register (`POST /api/auth/register`)
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "StrongPassword!123",
  "confirmPassword": "StrongPassword!123",
  "role": "patient"
}
```
- **Expected:** `201 Created` with `data.user`, `data.accessToken`, and `data.csrfToken`.

## 2. Login (`POST /api/auth/login`)
- **Body:**
```json
{
  "email": "aarav@example.com",
  "password": "StrongPassword!123"
}
```
- **Expected:** `200 OK` with `data.user`, `data.accessToken`, and `data.csrfToken`.

## 3. Get Current User (`GET /api/auth/me`)
- **Headers:** `Authorization: Bearer <accessToken>`
- **Expected:** `200 OK` with `data.user`.

## 4. Refresh Access Token (`POST /api/auth/refresh`)
- **Headers:** `x-csrf-token: <csrfToken>` (cookies sent automatically by Postman)
- **Expected:** `200 OK` with new `data.accessToken` and rotated `refreshToken` + `csrfToken` cookies.

## 5. Change Password (`POST /api/auth/change-password`)
- **Headers:** `Authorization: Bearer <accessToken>`, `Content-Type: application/json`
- **Body:**
```json
{
  "currentPassword": "StrongPassword!123",
  "newPassword": "NewStrongPassword!456",
  "confirmNewPassword": "NewStrongPassword!456"
}
```
- **Expected:** `200 OK` (revokes all refresh sessions).

## 6. Forgot Password (`POST /api/auth/forgot-password`)
- **Body:**
```json
{
  "email": "aarav@example.com"
}
```
- **Expected:** `200 OK` with generic message (prevents account enumeration).

## 7. Reset Password (`POST /api/auth/reset-password`)
- **Body:**
```json
{
  "token": "<raw-reset-token-from-email>",
  "password": "ResetPassword!789",
  "confirmPassword": "ResetPassword!789"
}
```
- **Expected:** `200 OK`.

## 8. Verify Email (`POST /api/auth/verify-email`)
- **Body:**
```json
{
  "token": "<raw-verification-token-from-email>"
}
```
- **Expected:** `200 OK` with `data.user.emailVerified: true`.

## 9. Logout (`POST /api/auth/logout`)
- **Headers:** `x-csrf-token: <csrfToken>` (cookies sent automatically by Postman)
- **Expected:** `200 OK`, refresh session revoked, cookies cleared.
