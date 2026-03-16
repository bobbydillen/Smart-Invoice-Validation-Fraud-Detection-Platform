pipeline {
    agent any

    environment {
        NODE_ENV = 'production'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Checking out source code from Git Repository...'
                // git branch: 'main', url: 'https://github.com/organization/smart-invoice-platform.git'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('backend') {
                    echo 'Installing npm dependencies...'
                    sh 'npm install'
                }
            }
        }

        stage('Run Unit & API Tests') {
            steps {
                dir('backend') {
                    echo 'Running automated tests...'
                    sh 'npm test'
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                echo 'Packaging application into container...'
                sh 'docker build -t smart-invoice-backend:latest ./backend'
            }
        }

        stage('Deploy to Cloud Target (Staging)') {
            steps {
                echo 'Deploying to Staging Environment...'
                // e.g., deploy to AWS ECS or similar
                sh 'docker run -d -p 3000:3000 smart-invoice-backend:latest'
            }
        }
    }

    post {
        success {
            echo 'Pipeline completed successfully. Code deployed to Staging.'
        }
        failure {
            echo 'Build failed. Notifying engineering team.'
        }
    }
}
