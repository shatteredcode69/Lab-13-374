#!/bin/bash
set -e
systemctl is-active --quiet nginx
test -s /var/www/student-task-manager/index.html
curl --fail --silent http://127.0.0.1/ >/dev/null
echo "Student Task Manager is responding locally."
