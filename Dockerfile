FROM node:22-bookworm

WORKDIR /app

# Install Docker CLI for managing workspace containers
RUN apt-get update && apt-get install -y \
    docker.io \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build Next.js
RUN npm run build

# Create workspace directory
RUN mkdir -p workspace/projects

EXPOSE 3000

CMD ["npm", "start"]
