# guany.me API 文档

公开 API 提供网站展示的 GitHub 个人资料和精选仓库。两个接口都只读，无需 API 密钥。请求与响应字段见 [OpenAPI 规范](/openapi.json)。

| 请求                    | 返回内容                                       |
| ----------------------- | ---------------------------------------------- |
| `GET /api/github/user`  | GitHub 用户名、资料链接和简介等公开信息        |
| `GET /api/github/repos` | 至多六个精选公开仓库，包含名称、简介和源码链接 |

```sh
curl --fail https://guany.me/api/github/repos
```

成功响应使用 `application/json`。上游服务不可用时，接口返回 `application/problem+json`，包含状态和原因，可稍后重试。仓库接口只提供精选项目，完整清单请访问项目目录或 GitHub。
