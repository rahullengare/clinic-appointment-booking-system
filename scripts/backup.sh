#!/bin/bash
DATE=$(date +%F)
mongodump --uri="$MONGO_URI" --out=/home/ubuntu/backups/$DATE
echo "Backup done for $DATE"