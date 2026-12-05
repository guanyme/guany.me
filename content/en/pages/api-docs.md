# guany.me API documentation

The public API returns the GitHub profile and featured repositories displayed on this site. Both endpoints are read-only and available without an API key. Use the [OpenAPI specification](/openapi.json) for the request and response schemas.

| Request                 | Response                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `GET /api/github/user`  | Public profile metadata such as the account name, profile link, and biography           |
| `GET /api/github/repos` | Up to six featured public repositories, including names, descriptions, and source links |

```sh
curl --fail https://guany.me/api/github/repos
```

Successful responses use `application/json`. An upstream failure returns an `application/problem+json` response with a status and detail. Retry later if GitHub data is unavailable. The featured list is a small selection rather than a paginated mirror of GitHub.
