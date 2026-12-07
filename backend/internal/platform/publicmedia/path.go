package publicmedia

import (
	"path"
	"regexp"
	"strings"
)

const FallbackPath = "/images/demo-placeholder.png"

var rasterPath = regexp.MustCompile(`^/images/(?:[A-Za-z0-9][A-Za-z0-9_-]*/)*[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp|avif)$`)

// ValidPath restricts publicly rendered artwork to local raster assets.
func ValidPath(value string) bool {
	return len(value) <= 512 && rasterPath.MatchString(value) && path.Clean(value) == value && !strings.Contains(value, "\\")
}
