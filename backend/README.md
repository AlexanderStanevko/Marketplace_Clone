# Backend

Independent Go module for the marketplace REST API. Use Go 1.26 or later and run these commands from this directory.

| Command | Purpose |
|---|---|
| `go run ./cmd/server` | Start the API at `127.0.0.1:8080` by default |
| `gofmt -l cmd internal` | List Go files that need formatting |
| `go vet ./...` | Run native Go static analysis |
| `go test ./...` | Test configuration, shutdown, routing and response contracts |
| `go build ./...` | Compile all backend packages |

The server reads `HTTP_ADDR` and `LOG_LEVEL` from the process environment. Defaults are documented in `.env.example`. For example, set `$env:HTTP_ADDR = '127.0.0.1:8081'` in PowerShell before starting the process. The Go executable reads the process environment directly.

Try `curl.exe -i http://127.0.0.1:8080/api/v1/health` or `curl.exe -i http://127.0.0.1:8080/healthz`. Both report process liveness. PostgreSQL runs separately through the [root Compose setup](../README.md#local-startup).
