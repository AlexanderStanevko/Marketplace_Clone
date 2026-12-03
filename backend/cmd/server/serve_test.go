package main

import (
	"context"
	"fmt"
	"io"
	"net"
	"net/http"
	"sync"
	"testing"
	"time"
)

func TestServeDrainsAnActiveRequestWhenCanceled(t *testing.T) {
	deadline, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	ctx, stop := context.WithCancel(deadline)
	defer stop()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	requestStarted := make(chan struct{})
	requestReleased := make(chan struct{})
	release := sync.OnceFunc(func() { close(requestReleased) })
	defer release()
	shutdownStarted := make(chan struct{})
	server := &http.Server{Handler: http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		close(requestStarted)
		<-requestReleased
		_, _ = io.WriteString(w, "finished")
	})}
	server.RegisterOnShutdown(func() { close(shutdownStarted) })
	serverResult := make(chan error, 1)
	go func() { serverResult <- serve(ctx, server, listener) }()
	request, err := http.NewRequestWithContext(deadline, http.MethodGet, "http://"+listener.Addr().String(), nil)
	if err != nil {
		t.Fatal(err)
	}
	requestResult := make(chan error, 1)
	go func() {
		response, err := http.DefaultClient.Do(request)
		if err == nil {
			defer response.Body.Close()
			body, readErr := io.ReadAll(response.Body)
			err = readErr
			if err == nil && (response.StatusCode != http.StatusOK || string(body) != "finished") {
				err = fmt.Errorf("response = %d %q", response.StatusCode, body)
			}
		}
		requestResult <- err
	}()

	waitFor(t, deadline, requestStarted, "request to enter handler")
	stop()
	waitFor(t, deadline, shutdownStarted, "shutdown to start")

	select {
	case err := <-serverResult:
		t.Fatalf("server exited before request finished: %v", err)
	default:
	}
	release()
	for _, result := range []<-chan error{requestResult, serverResult} {
		select {
		case err := <-result:
			if err != nil {
				t.Error(err)
			}
		case <-deadline.Done():
			t.Fatal("request or server did not finish")
		}
	}
}

func waitFor(t *testing.T, ctx context.Context, signal <-chan struct{}, action string) {
	t.Helper()
	select {
	case <-signal:
	case <-ctx.Done():
		t.Fatalf("timed out waiting for %s", action)
	}
}
