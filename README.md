# Student Task Manager — AWS CI/CD Lab 13

**Student:** Muhammad Abbas  
**Registration:** 23MDBCS374  
**Lab:** 13 — CI/CD with AWS

A static student task-management web app deployed to an Ubuntu EC2 instance using GitHub, AWS CodePipeline, CodeBuild, and CodeDeploy.

## Features
- Add tasks with High, Normal, or Low priority
- Mark tasks complete, filter tasks, and delete tasks
- Summary counters for total, completed, and remaining tasks
- Persists task data in the browser using localStorage
- Responsive layout; no database or paid third-party service required

## Repository contents
- `index.html`, `styles.css`, `app.js`: application
- `buildspec.yml`: CodeBuild build and validation instructions
- `appspec.yml`: CodeDeploy file mapping and lifecycle hooks
- `scripts/`: stop, permission, restart, and validation scripts

## Important deployment assumptions
This project targets **Ubuntu Server 22.04 LTS** on EC2. The EC2 instance must have an instance profile with `AmazonEC2RoleforAWSCodeDeploy` (or equivalent least-privilege permissions) and `AmazonSSMManagedInstanceCore` if you want Systems Manager access. The CodeDeploy agent must be installed and running. NGINX serves the static site from `/var/www/student-task-manager`.

## CI/CD flow
1. Push changes to the GitHub repository.
2. CodePipeline detects the source change.
3. CodeBuild checks required files and JavaScript syntax, then publishes an artifact.
4. CodeDeploy deploys the artifact to the EC2 instance selected by the deployment group's tag.
5. NGINX restarts and the validation hook checks the local HTTP response.

## Before uploading to GitHub
Create an empty GitHub repository, then from this folder run:

```bash
git init
git add .
git commit -m "Initial Student Task Manager application"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Do not commit AWS access keys, passwords, private keys, or other secrets.

## EC2 setup (Ubuntu 22.04)
Launch an Ubuntu Server 22.04 instance. Attach the EC2 instance role described above. Allow inbound TCP 80 from your own public IP for testing (or a suitably restricted audience). For SSH, restrict TCP 22 to your own public IP.

Connect to the instance and run:

```bash
sudo apt update
sudo apt install -y ruby-full wget nginx curl
sudo systemctl enable --now nginx
cd /home/ubuntu
wget https://aws-codedeploy-us-east-1.s3.us-east-1.amazonaws.com/latestv2/install
chmod +x ./install
sudo ./install auto
sudo systemctl enable --now codedeploy-agent
sudo systemctl status codedeploy-agent --no-pager
```

For a region other than `us-east-1`, replace the bucket and region in the URL with the official regional values. The `latestv2/` installer is the current 2.x agent path; confirm the agent is active before creating a deployment.

Create the web root:

```bash
sudo mkdir -p /var/www/student-task-manager
sudo chown -R www-data:www-data /var/www/student-task-manager
sudo tee /etc/nginx/sites-available/student-task-manager >/dev/null <<'NGINX'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    root /var/www/student-task-manager;
    index index.html;
    location / {
        try_files $uri $uri/ =404;
    }
}
NGINX
sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sfn /etc/nginx/sites-available/student-task-manager /etc/nginx/sites-enabled/student-task-manager
sudo nginx -t
sudo systemctl reload nginx
```

The site root is `/var/www/student-task-manager`. Test with `sudo nginx -t`, then reload NGINX.

## AWS resources and roles
- **EC2 instance role:** trusted entity `ec2.amazonaws.com`; attach `AmazonEC2RoleforAWSCodeDeploy` and `AmazonSSMManagedInstanceCore` (the latter is for Systems Manager access).
- **CodeDeploy service role:** trusted entity `codedeploy.amazonaws.com`; attach `AWSCodeDeployRole`.
- **CodePipeline service role:** trusted entity `codepipeline.amazonaws.com`; create through the pipeline wizard or use an appropriately scoped role. It needs access to the source connection, artifact bucket, CodeBuild, and CodeDeploy actions.
- **CodeBuild service role:** trusted entity `codebuild.amazonaws.com`; grant CloudWatch Logs permissions and access to the pipeline artifact bucket. The console can create this role when the build project is created.

Use the IAM role wizard and managed policies where appropriate for this teaching lab; for production, scope permissions to the exact resources and actions.

## Create the AWS resources
1. Choose one AWS Region and use it consistently for EC2, CodeDeploy, CodeBuild, and CodePipeline.
2. In IAM, create the EC2 instance role and CodeDeploy service role above.
3. Launch Ubuntu 22.04 EC2; attach the EC2 role; add tag `Name=StudentTaskManager`; allow HTTP on port 80 and restricted SSH; install CodeDeploy agent and NGINX.
4. In CodeDeploy, create an application with compute platform **EC2/On-premises**. Create an **In-place** deployment group, select the CodeDeploy service role, and target EC2 instances by the `Name` tag `StudentTaskManager`.
5. In CodeBuild, create a project using GitHub as source (or let CodePipeline provide the source), managed image `Ubuntu`, standard runtime, and buildspec file `buildspec.yml`. Enable CloudWatch logs.
6. In CodePipeline, create a pipeline with source provider **GitHub (via GitHub App / CodeConnections)** and connect your GitHub account. Select the repository and branch `main`. Add a build stage using the CodeBuild project. Add a deploy stage using CodeDeploy, the application, and deployment group. Use the CodeBuild output artifact as deploy input.
7. Save the pipeline and allow the first execution to complete.

## Test automatic deployment
Edit a visible heading in `index.html`, commit and push the change to GitHub. Confirm a new pipeline execution starts and all stages succeed. Refresh the EC2 public IPv4 address in a browser to verify the updated page.

## Cost and cleanup
EC2, EBS storage, public IPv4, CodeBuild build minutes, CodePipeline, logs, and artifact storage can incur charges depending on region, instance type, and current pricing. Promotional credits may offset eligible charges but do not guarantee zero cost. Stop or terminate resources when finished, and delete unused pipeline/build/deployment resources and artifact buckets only after confirming they are not shared with other work. Retain screenshots of successful stages and the deployed application for the lab submission.
