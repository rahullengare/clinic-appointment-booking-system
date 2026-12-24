# Deployment Guide

## Environments
- Staging: develop branch - for testing
- Production: main branch - for live users

## CI/CD
- On every Pull Request, GitHub Actions automatically checks:
    1. Backend - npm ci + npm test
    2. Frontend - npm ci + npm run build
- Workflow file: .github/workflows/ci.yml

## Backup Automation
- Backup script: scripts/backup.sh
- Cron job for daily automatic backup at 2 AM:
  0 2 * * * /home/ubuntu/backup.sh
- Backup location: /home/ubuntu/backups/<date>

## Restore
- mongorestore --uri="$MONGO_URI" /home/ubuntu/backups/<date>

## Team Roles
- Backend: Prachi
- Frontend: Niya
- Docker / EC2: Mangesh
- CI/CD / Backup: Nisha