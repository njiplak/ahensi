/**
 * Read the XSRF-TOKEN cookie that Laravel sets on every response.
 * The value is URL-encoded (because it's encrypted), so we decode it.
 * This token is sent back via the X-XSRF-TOKEN header, which Laravel's
 * VerifyCsrfToken middleware decrypts and validates.
 */
export function getCsrfToken(): string {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

/**
 * Returns common headers for JSON fetch requests that need CSRF protection.
 */
export function jsonHeaders(): Record<string, string> {
    return {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-XSRF-TOKEN': getCsrfToken(),
    };
}
