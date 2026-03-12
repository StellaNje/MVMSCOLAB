# System Design Document: Military Visitor Management System (MVMS)

**Author:** Manus AI

**Date:** March 2, 2026

## 1. System Architecture

The MVMS will be built using a modern, scalable, and secure architecture. The system will consist of a web application for administrative tasks and officer pre-registration, a mobile application for gate personnel, a robust backend to handle business logic and data processing, and a secure database.

### 1.1. High-Level Architecture

The architecture will be based on a microservices pattern to ensure modularity and scalability. The core components are:

*   **Web Application (Frontend):** A React-based single-page application (SPA) for administrators and military officers.
*   **Mobile Application (Frontend):** A React Native application for gate personnel to manage visitor check-in and check-out.
*   **Backend Services:** A set of Node.js microservices to handle user authentication, visitor management, OCR integration, and reporting.
*   **Database:** A MySQL database to store all system data.
*   **Cloud Infrastructure:** The entire system will be deployed on a cloud platform (e.g., AWS, Google Cloud) for high availability and scalability.

## 2. Technology Stack

| Component | Technology | Justification |
| :--- | :--- | :--- |
| **Web Frontend** | React, TypeScript, Tailwind CSS | A modern and efficient stack for building responsive and interactive user interfaces. |
| **Mobile Frontend** | React Native, TypeScript, Tailwind CSS | Allows for cross-platform development (iOS and Android) with a single codebase. |
| **Backend** | Node.js, Express.js, Drizzle ORM | A lightweight and performant stack for building scalable backend services. Drizzle ORM provides a type-safe and intuitive way to interact with the database. |
| **Database** | MySQL | A reliable and widely-used relational database suitable for structured data. |
| **OCR Integration** | Regula SDK | A powerful and accurate OCR solution with a comprehensive API for ID card data extraction. |
| **Deployment** | Docker, Kubernetes | Containerization and orchestration for simplified deployment, scaling, and management. |

## 3. Database Schema

The database will be designed to store all information related to visitors, hosts, and system users.

### 3.1. `users` table

| Column | Data Type | Description |
| :--- | :--- | :--- |
| `id` | INT (PK) | Unique identifier for each user. |
| `service_number` | VARCHAR(255) | Service number of the military officer. |
| `rank` | VARCHAR(255) | Rank of the military officer. |
| `name` | VARCHAR(255) | Full name of the user. |
| `email` | VARCHAR(255) | Email address of the user (for login). |
| `password_hash` | VARCHAR(255) | Hashed password for authentication. |
| `role` | ENUM('admin', 'officer', 'gate_personnel') | Role of the user in the system. |

### 3.2. `visitors` table

| Column | Data Type | Description |
| :--- | :--- | :--- |
| `id` | INT (PK) | Unique identifier for each visitor. |
| `full_name` | VARCHAR(255) | Full name of the visitor. |
| `id_number` | VARCHAR(255) | ID number of the visitor. |
| `vehicle_reg_number` | VARCHAR(255) | Vehicle registration number. |
| `mobile_number` | VARCHAR(255) | Mobile number of the visitor. |
| `id_card_image_url` | VARCHAR(255) | URL of the scanned ID card image. |

### 3.3. `visits` table

| Column | Data Type | Description |
| :--- | :--- | :--- |
| `id` | INT (PK) | Unique identifier for each visit. |
| `visitor_id` | INT (FK) | Foreign key referencing the `visitors` table. |
| `host_id` | INT (FK) | Foreign key referencing the `users` table (the person being visited). |
| `time_in` | DATETIME | Timestamp of the visitor's check-in. |
| `time_out` | DATETIME | Timestamp of the visitor's check-out. |
| `status` | ENUM('pre-registered', 'checked-in', 'checked-out') | Current status of the visit. |

## 4. API Specification

The backend will expose a RESTful API for the web and mobile applications to consume.

### 4.1. Authentication

*   `POST /api/auth/login`: Authenticate a user and return a JWT token.

### 4.2. Visitors

*   `POST /api/visitors`: Create a new visitor.
*   `GET /api/visitors`: Get a list of all visitors.
*   `GET /api/visitors/:id`: Get details of a specific visitor.

### 4.3. Visits

*   `POST /api/visits/pre-register`: Pre-register a visitor.
*   `POST /api/visits/check-in`: Check-in a visitor.
*   `POST /api/visits/check-out`: Check-out a visitor.
*   `GET /api/visits`: Get a list of all visits.

### 4.4. OCR

*   `POST /api/ocr/scan`: Scan an ID card image and return the extracted data.

## 5. OCR Integration

The Regula Document Reader SDK will be integrated into the backend. The mobile application will capture an image of the ID card and send it to the `/api/ocr/scan` endpoint. The backend will then use the Regula SDK to process the image, extract the data, and return it to the mobile app to pre-fill the visitor registration form.

## 6. Deployment Strategy

The entire system will be containerized using Docker and deployed to a Kubernetes cluster on a cloud platform. This will ensure high availability, automatic scaling, and simplified management. A CI/CD pipeline will be set up to automate the build, testing, and deployment process.
