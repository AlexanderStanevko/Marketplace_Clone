package dbverify

import (
	"io"
	"testing"
)

func TestDemoRequiresExplicitConfirmationAndExactVerifiedEndpoint(t *testing.T) {
	const endpoint = "ep-market-demo.c-2.us-east-1.aws.neon.tech"
	if _, err := parse([]string{demoCommand, "--endpoint", endpoint}, io.Discard); err == nil {
		t.Fatal("demo workflow needs explicit production confirmation")
	}
	cases := []struct {
		name, host, user, database, mode, confirm string
		valid                                     bool
	}{
		{"direct", endpoint, demoOwner, demoDatabase, "verify-full", endpoint, true},
		{"different endpoint", endpoint, demoOwner, demoDatabase, "verify-full", "ep-different.c-2.us-east-1.aws.neon.tech", false},
		{"wrong database", endpoint, demoOwner, "other", "verify-full", endpoint, false},
		{"runtime buyer", endpoint, scratchRuntime, demoDatabase, "verify-full", endpoint, false},
		{"pooler", "ep-market-demo-pooler.c-2.us-east-1.aws.neon.tech", demoOwner, demoDatabase, "verify-full", "ep-market-demo-pooler.c-2.us-east-1.aws.neon.tech", false},
		{"foreign domain", "ep-market-demo.us.example.invalid", demoOwner, demoDatabase, "verify-full", "ep-market-demo.us.example.invalid", false},
		{"unverified TLS", endpoint, demoOwner, demoDatabase, "require", endpoint, false},
		{"loopback", loopbackHost, demoOwner, demoDatabase, "disable", loopbackHost, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			target, err := parseTarget("postgresql://" + c.user + ":synthetic@" + c.host + ":5432/" + c.database + "?sslmode=" + c.mode)
			if err == nil {
				err = validateDemoTarget(target, c.confirm)
			}
			if (err == nil) != c.valid {
				t.Fatalf("unexpected demo target validation: %v", err)
			}
		})
	}
}
