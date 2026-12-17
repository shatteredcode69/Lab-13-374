#!/bin/bash
set -e
mkdir -p /var/www/student-task-manager
chown -R www-data:www-data /var/www/student-task-manager
find /var/www/student-task-manager -type d -exec chmod 755 {} \;
find /var/www/student-task-manager -type f -exec chmod 644 {} \;
