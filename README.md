# api

The backend of [IskPrinter](https://iskprinter.com)

## Setup

1. Install the NodeJS dependencies.
    ```
    npm install
    ```
1. Generate keys and certificates.
    ```
    ./scripts/generate-keys.sh
    ```
1. For MacOS, add the TLS certificate to your `login` keychain. Then, inside Keychain Access, double-click on each certificate and set the trust level as "Always Trusted".

## Usage

1. Start a MongoDB container in a separate shell process.
    ```
    container run \
        --name mongodb \
        --publish 127.0.0.1:27017:27017 \
        --rm \
        --volume mongodb:/data/db \
        mongo:8 \
        --bind_ip_all \
        --ipv6
1. Export the relevant environment variables into the shell.
    ```
    export DB_URL="mongodb://[$(
        container inspect mongodb \
        | jq -er '.[0].status.networks[0].ipv6Address | capture("^(?<ipAddress>[^/]+)/.*$") | .ipAddress'
    )]:27017"
    export CLIENT_ID='<client-id>'
    export CLIENT_SECRET='<client-secret>'
    export JWT_PUBLIC_KEY_PATH='<path-to-jwt-public-key>'
    export JWT_PRIVATE_KEY_PATH='<path-to-jwt-private-key>'
    ```
1. Start the dev server.
    ```
    npm start
    ```
    This will:
    * Activate continuous TypeScript compilation (`tsc --watch`)
    * Serve the compiled output, restarting on changes (`node --watch`)

## Configuration

The following environment variables are supported.

| Name | Description | Required | Default |
| --- | --- | --- | --- |
| FRONTEND_URLS | A comma-delimited string of frontend URLS. Used to set the CORS header. | false | None |
