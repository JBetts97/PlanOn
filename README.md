# PlanOn

An open-source event planning application that helps organisers coordinate events with their attendees. Organizers can invite participants, and everyone can vote on important decisions like dates, accommodation, flights, activities, and more!

## Features

- **Event Management**: Create and manage multiple events
- **Attendee Invitations**: Invite people via email or unique links
- **Voting System**: Attendees can vote on:
  - Event dates & times
  - Accommodation options
  - Flight preferences
  - Activities & itinerary items
- **Real-time Updates**: See live voting results
- **Responsive Design**: Works on desktop and mobile

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/jbetts97/planon.git
cd planon

# 2. Create environment file
cp backend/.env.example backend/.env

# 3. Start with Docker (requires Docker & Docker Compose)
# Set required environment variables
export POSTGRES_PASSWORD=your-secure-password
export JWT_SECRET=your-random-secret-key

# 4. Start the application
docker-compose up
```

Visit `http://localhost` to see the application.

## Development Setup

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (20.10+)
- [Docker Compose](https://docs.docker.com/compose/install/) (1.29+)
- Git

### Environment Variables

Create a `.env` file in the `backend` directory:

```bash
# Required
POSTGRES_PASSWORD=your-secure-database-password
JWT_SECRET=your-random-jwt-secret

# Optional (defaults provided)
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3000
PORT=3000
NODE_ENV=development
```

| Variable | Description | Default |
|----------|-------------|---------|
| `POSTGRES_PASSWORD` | **Required.** Database password | - |
| `JWT_SECRET` | Secret for signing JWT tokens | Random dev string |
| `FRONTEND_URL` | Frontend URL for invitation links | `http://localhost:5173` |
| `BACKEND_URL` | Backend API URL | `http://localhost:3000` |
| `PORT` | Backend server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |

### Running with Docker Compose

```bash
# Start all services (frontend, backend, database)
docker-compose up

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Running Outside Docker

If you prefer to run services directly on your machine:

**Backend:**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your settings
npx prisma migrate dev --name init
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### Available Scripts

**Backend:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Lint code
- `npm run test` - Run tests

**Frontend:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Lint code

## Production Deployment

### Building for Production

```bash
# Build frontend
cd frontend
npm run build

# Backend uses Node.js - no separate build step needed for production
# Just use 'npm run start' after building
```

### Environment Considerations

For production, ensure you:

1. **Set strong secrets:**
   ```bash
   POSTGRES_PASSWORD=$(openssl rand -hex 32)
   JWT_SECRET=$(openssl rand -hex 64)
   ```

2. **Use HTTPS** (see reverse proxy section below)

3. **Set `NODE_ENV=production`**

4. **Configure `FRONTEND_URL`** to your actual domain

### Self-Hosting Recommendations

#### Option 1: VPS (DigitalOcean, Linode, Hetzner, etc.)

1. **Server Setup:**
   ```bash
   # Create a Ubuntu 22.04 VPS
   ssh root@your-server
   apt update && apt upgrade -y
   ```

2. **Install Docker:**
   ```bash
   curl -fsSL https://get.docker.com | sh
   systemctl enable docker
   ```

3. **Deploy:**
   ```bash
   # Clone your repository
   git clone your-repo planon
   cd planon

   # Create production .env file
   cp backend/.env.example backend/.env
   nano backend/.env  # Set strong passwords

   # Update docker-compose.yml for production (remove volume mounts for src)
   # Or create docker-compose.prod.yml

   # Start services
   docker-compose up -d
   ```

#### Option 2: Reverse Proxy with SSL (Recommended)

Use a reverse proxy like **Caddy**, **Traefik**, or **Nginx** to handle HTTPS automatically.

**Using Caddy (simplest):**

1. Update `docker-compose.yml` to not map ports directly:
   ```yaml
   services:
     frontend:
       # remove ports section
     backend:
       # remove ports section
   ```

2. Create a `Caddyfile`:
   ```
   your-domain.com {
       reverse_proxy frontend:80
   }

   api.your-domain.com {
       reverse_proxy backend:3000
   }
   ```

3. Run Caddy:
   ```bash
   docker run -d -p 80:80 -p 443:443 \
     -v /var/caddy:/data \
     -v $(pwd)/Caddyfile:/etc/Caddyfile \
     caddy caddy
   ```

**Using Traefik with Docker:**

1. Add labels to your services in `docker-compose.yml`:
   ```yaml
   services:
     frontend:
       labels:
         - "traefik.http.routers.frontend.rule=Host(`your-domain.com`)"
     backend:
       labels:
         - "traefik.http.routers.api.rule=Host(`api.your-domain.com`)"
   ```

#### Database Backup

Regular backups are essential. Create a backup script:

```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
docker exec planon-postgres-1 pg_dump -U planon planon > backup_$DATE.sql

# Keep only last 7 days
find . -name "backup_*.sql" -mtime +7 -delete
```

Run daily with cron:
```bash
crontab -e
0 2 * * * /path/to/backup.sh
```

#### Systemd Service (Optional)

For auto-restart on server reboot:

```ini
# /etc/systemd/system/planon.service
[Unit]
Description=PlanOn Event Planner
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
WorkingDirectory=/opt/planon
ExecStart=/usr/bin/docker-compose up -d
ExecStop=/usr/bin/docker-compose down
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

Enable with:
```bash
sudo systemctl daemon-reload
sudo systemctl enable planon
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Zod

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting pull requests:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Contact

For questions or support, please open an issue in this repository.

---

**Made with React & Node.js**