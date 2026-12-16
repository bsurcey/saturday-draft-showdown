FROM public.ecr.aws/aws-cli/aws-cli:latest AS awscli
FROM public.ecr.aws/lambda/nodejs:22

RUN dnf install -y git-core openssl && dnf clean all
COPY --from=awscli /usr/local/aws-cli /usr/local/aws-cli
# The Lambda runtime's OpenSSL libraries are incompatible with the system CLI.
RUN printf '%s\n' '#!/bin/sh' 'unset LD_LIBRARY_PATH' 'exec /usr/bin/openssl "$@"' \
    > /usr/local/bin/openssl \
    && chmod 0755 /usr/local/bin/openssl \
    && ln -s /usr/local/aws-cli/v2/current/bin/aws /usr/local/bin/aws \
    && aws --version && git --version && openssl version

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY netlify/lib/ledger.mjs ./netlify/lib/
COPY scripts/ledger-backup.mjs scripts/backup-lambda.mjs ./scripts/

CMD ["scripts/backup-lambda.handler"]
