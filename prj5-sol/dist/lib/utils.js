/** Given a baseUrl and req, return a URL object which contains
 *  req as query-parameters appended to baseUrl.
 */
export function makeQueryUrl(baseUrl, req) {
    const url = new URL(baseUrl);
    Object.entries(req).forEach(([k, v]) => url.searchParams.append(k, v));
    return url;
}
//# sourceMappingURL=utils.js.map