#!/bin/bash

# Redirect stderr to stdout so execute_command does not fail because of stderr output
exec 2>&1

set -e

# Get the directory the script lives in (the .zscripts directory, i.e. workspace-agent/.zscripts)
# Use $0 to obtain the script path (works with both sh and bash)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Next.js project path
NEXTJS_PROJECT_DIR="/home/z/my-project"

# Check whether the Next.js project directory exists
if [ ! -d "$NEXTJS_PROJECT_DIR" ]; then
    echo "❌ Error: Next.js project directory does not exist: $NEXTJS_PROJECT_DIR"
    exit 1
fi

echo "🚀 Starting build of the Next.js app and mini-services..."
echo "📁 Next.js project path: $NEXTJS_PROJECT_DIR"

# Switch into the Next.js project directory
cd "$NEXTJS_PROJECT_DIR" || exit 1

# Set environment variables
export NEXT_TELEMETRY_DISABLED=1

BUILD_DIR="/tmp/build_fullstack_$BUILD_ID"
echo "📁 Cleaning and creating build directory: $BUILD_DIR"
mkdir -p "$BUILD_DIR"

# Install dependencies
echo "📦 Installing dependencies..."
bun install

# Build the Next.js app
echo "🔨 Building the Next.js app..."
bun run build

# Verify that the standalone server entry was generated (deployment success guard).
# Next only emits .next/standalone/server.js when next.config sets output:"standalone".
# If the user or AI edits the project and removes/rewrites that config, bun run build
# still succeeds (static assets are produced as usual with exit code 0), but standalone
# is missing — the package has no server.js, so after deployment to FC, start.sh cannot
# find next-service-dist/server.js → Next never starts → Caddy reverse-proxies an empty
# port 3000 → the FC health check times out after 120s and fails (the main cause of the
# warmup_412 / FunctionNotStarted errors seen in production).
# Self-heal here: only when it is genuinely missing, add output:"standalone" back into
# next.config and rebuild. For a normal project (server.js already generated) this whole
# block is skipped and no user files are read or written.
if [ ! -f ".next/standalone/server.js" ]; then
    echo "⚠️  Build did not produce .next/standalone/server.js; starting self-heal of the next.config output setting..."
    NEXT_CONFIG_FILE="$(ls next.config.ts next.config.js next.config.mjs next.config.cjs 2>/dev/null | head -1)"

    if [ -z "$NEXT_CONFIG_FILE" ]; then
        echo "❌ Build failed: no next.config.* found, cannot generate standalone deployment output."
        exit 1
    fi

    if grep -Eq "output\s*:\s*['\"]standalone['\"]" "$NEXT_CONFIG_FILE"; then
        # standalone is already declared yet server.js was still not produced, so this is not
        # a missing config (the build may have genuinely errored, a custom distDir, etc.).
        # Do not blindly rewrite the user's config; fail and surface the reason directly.
        echo "❌ Build failed: $NEXT_CONFIG_FILE already contains output:\"standalone\", but .next/standalone/server.js was still not generated."
        echo "   Please check the build log above for errors or the project's custom build configuration."
        exit 1
    fi

    if grep -Eq "output\s*:\s*['\"]" "$NEXT_CONFIG_FILE"; then
        # An output other than standalone is already declared (e.g. \"export\" static export,
        # or any value other than \"standalone\"). \"export\" is mutually exclusive with this
        # deployment model (standalone + custom server) — we cannot inject a second output to
        # override the user's intent (in a JS object a duplicate key takes the last value, so
        # the injection would not take effect anyway). Fail explicitly.
        echo "❌ Build failed: $NEXT_CONFIG_FILE already declares a non-standalone output (e.g. \"export\" static export), which is incompatible with the current deployment model."
        echo "   This deployment requires output:\"standalone\". Please switch to standalone, or confirm whether this project should use static hosting instead of the sandbox deployment."
        exit 1
    fi

    echo "🔧 Detected that $NEXT_CONFIG_FILE is missing output:\"standalone\"; injecting it automatically and rebuilding..."
    cp "$NEXT_CONFIG_FILE" "${NEXT_CONFIG_FILE}.zbak"
    # Insert output:\"standalone\" right after the opening brace of the first config object
    # literal, covering common scaffold patterns: const nextConfig...= {  /  export default {  /  module.exports = {
    perl -0pi -e 's/((?:const\s+\w+[^=]*=|export\s+default|module\.exports\s*=)\s*\{)/$1\n  output: "standalone",/' "$NEXT_CONFIG_FILE"

    if ! grep -Eq "output\s*:\s*['\"]standalone['\"]" "$NEXT_CONFIG_FILE"; then
        echo "❌ Could not match an injectable config object; next.config uses a non-standard style and needs output:\"standalone\" added manually."
        echo "   Current contents of $NEXT_CONFIG_FILE:"
        cat "$NEXT_CONFIG_FILE"
        mv "${NEXT_CONFIG_FILE}.zbak" "$NEXT_CONFIG_FILE"
        exit 1
    fi

    echo "🔨 Injected output:\"standalone\", rebuilding..."
    bun run build

    if [ ! -f ".next/standalone/server.js" ]; then
        echo "❌ After injecting output:\"standalone\" and rebuilding, .next/standalone/server.js was still not generated."
        exit 1
    fi
    echo "✅ Self-heal succeeded: the standalone server entry was generated."
fi

# Build mini-services
# Check whether a mini-services directory exists under the Next.js project directory
if [ -d "$NEXTJS_PROJECT_DIR/mini-services" ]; then
    echo "🔨 Building mini-services..."
    # Use the mini-services scripts under the workspace-agent directory
    sh "$SCRIPT_DIR/mini-services-install.sh"
    sh "$SCRIPT_DIR/mini-services-build.sh"

    # Copy mini-services-start.sh into the mini-services-dist directory
    echo "  - Copying mini-services-start.sh to $BUILD_DIR"
    cp "$SCRIPT_DIR/mini-services-start.sh" "$BUILD_DIR/mini-services-start.sh"
    chmod +x "$BUILD_DIR/mini-services-start.sh"
else
    echo "ℹ️  mini-services directory does not exist, skipping"
fi

# Copy all build outputs into the temporary build directory
echo "📦 Collecting build outputs into $BUILD_DIR..."

# Copy the Next.js standalone build output
if [ -d ".next/standalone" ]; then
    echo "  - Copying .next/standalone"
    cp -r .next/standalone "$BUILD_DIR/next-service-dist/"
fi

# Copy the Next.js static files
if [ -d ".next/static" ]; then
    echo "  - Copying .next/static"
    mkdir -p "$BUILD_DIR/next-service-dist/.next"
    cp -r .next/static "$BUILD_DIR/next-service-dist/.next/"
fi

# Copy the public directory
if [ -d "public" ]; then
    echo "  - Copying public"
    cp -r public "$BUILD_DIR/next-service-dist/"
fi

# Python does not inherit the workspace-agent's /home/z/.venv. If the project contains
# Python sources or a dependency manifest, pin the production dependencies into the output
# at build time, and keep the Python sources at their project-relative paths.
PROJECT_DIR="$NEXTJS_PROJECT_DIR" BUILD_DIR="$BUILD_DIR" \
    bash "$SCRIPT_DIR/python-runtime-build.sh"

# When a Preview database is present, copy the existing data; otherwise initialize an empty
# database directly in the deployment output. The template source does not ship with
# db/custom.db, so we cannot assume dev.sh has run successfully before Deploy.
PROJECT_DIR="$NEXTJS_PROJECT_DIR" BUILD_DIR="$BUILD_DIR" \
    bash "$SCRIPT_DIR/database-runtime-build.sh"

# Copy Caddyfile (if present)
if [ -f "Caddyfile" ]; then
    echo "  - Copying Caddyfile"
    cp Caddyfile "$BUILD_DIR/"
else
    echo "ℹ️  Caddyfile not present, skipping"
fi

# Copy the start.sh script
echo "  - Copying start.sh to $BUILD_DIR"
cp "$SCRIPT_DIR/start.sh" "$BUILD_DIR/start.sh"
chmod +x "$BUILD_DIR/start.sh"

# Package into $BUILD_DIR.tar.gz
PACKAGE_FILE="${BUILD_DIR}.tar.gz"
echo ""
echo "📦 Packaging build outputs into $PACKAGE_FILE..."
cd "$BUILD_DIR" || exit 1
tar -czf "$PACKAGE_FILE" .
cd - > /dev/null || exit 1

# # Clean up the temporary directory
# rm -rf "$BUILD_DIR"

echo ""
echo "✅ Build complete! All outputs have been packaged into $PACKAGE_FILE"
echo "📊 Package file size:"
ls -lh "$PACKAGE_FILE"
