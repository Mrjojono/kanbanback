# Kanban Board for Atlas Tech Corp Ltd Engineers Task Management

## **Project Overview**

This project involves developing an advanced Kanban board application to help engineering teams manage tasks efficiently. The application will feature typical Kanban functionalities such as creating, updating, and moving tasks across columns (_To Do_, _In Progress_, _Done_), along with enhanced features like task filtering, sorting, and real-time collaboration with discussion threads.

---

## **Features**

### **Core Features**

- **Authentication**:
  - User account creation with email and password confirmation.
  - Secure login and logout functionality.
- **Task Management**:
  - Create tasks with detailed information (title, description, assignees, due dates, labels).
  - Drag-and-drop functionality to move tasks between columns.
- **Real-Time Collaboration**:
  - Real-time task updates using Firebase or similar technology.
  - Discussion threads for task-specific collaboration.
- **Filtering and Sorting**: *( This is optional, with bonus point if implemented )*
  - Filter tasks by status, assignee, label, or due date.
  - Sort tasks by priority, due date, or creation date.


### **Design and UX**

- **Responsive Design**:
  - Use the attached screenshot as reference or the Trello.com app
  - Fully functional across desktop, tablet, and mobile devices.
- **Accessibility**: *( This is optional, with bonus point if implemented )*
  - ARIA roles and screen reader support.
  - Full keyboard navigation for enhanced usability.

### **Middle-Tier Features**

- **API Development**:
  - Built with **NestJS**, providing RESTful endpoints for:
    - User authentication and management. Using Firebase for authentication is also permitted.
    - CRUD operations for tasks, labels, and users.
    - Task movement and column reorganization.
  - Real-time updates via WebSocket integration.
  - Pagination and search for efficient task filtering.
- **Data Storage**:
  - Persistent data storage using **Firebase**.
- **Additional Enhancements**:
  - Role-based access control (RBAC) for permissions (admin, member, viewer).
  - Task activity logging to track updates and changes.
  - Notifications and reminders for due tasks using Firebase Cloud Messaging (FCM).
  - Offline synchronization for disconnected users.

### **Performance and Security**

- Optimized for fast load times and smooth interactions.
- Input validation to protect against common vulnerabilities (e.g., XSS, SQL injection). *( This is optional, with bonus point if implemented )*
- Token-based authentication using JWT or OAuth.

### **Testing**: *( This is optional, with bonus point if implemented )*

- **Unit Tests**: Critical component testing.
- **End-to-End Tests**: Validation of core functionalities with Cypress or Selenium. 

### **Bonus Features** *( This is optional, with bonus point if implemented )*

- **Dark Mode**: A user-selectable dark theme for enhanced usability.
- **Offline Support**: Temporary task updates while offline.
- **Customizable Themes**: Allow users to personalize their experience.

---

## **Technologies**

- **Frontend**: React/Angular with state management (Redux, NgRx).
- **Styling**: SASS/SCSS for efficient and scalable styles.
- **Backend**: NestJS for API development.
- **Database**: Firebase for real-time data storage and updates.
- **Testing**: Cypress/Selenium for end-to-end testing.
- **Authentication**: JWT or OAuth for secure user sessions.

---

# Project Submission Guidelines

## Evaluation Criteria

### 1. Technical Proficiency

- **Frameworks and State Management**: Demonstrate expertise in using modern frontend frameworks and state management tools.
- **Proficiency**: Show strong skills in HTML, CSS, and JavaScript/TypeScript.

### 2. UX/UI Design

- **Intuitive Interfaces**: Ability to create a user-friendly and visually appealing interface.

### 3. Problem-Solving and Creativity

- Provide innovative solutions for task management and real-time collaboration.

### 4. Code Quality and Documentation

- **Maintainability**: Write clean, maintainable, and well-documented code.
- **Comments**: Include adequate comments to explain complex logic and decisions.

### 5. Communication and Presentation

- **Clarity**: Clearly explain design and development decisions.
- **Technical Communication**: Effectively convey technical concepts.

---

## Additional Considerations

- **Time Limit**: Complete the project within **16 business days** from the day of receipt.
- **Bonus Features**: Incorporate features like **dark mode**, **offline support**, etc., for extra credit.

---

## Important Notes

- **Confidentiality**: Treat this project as confidential. Do not share the repository or code publicly or with unauthorized individuals.
- **Original Work**: Ensure all code and assets are original. Properly attribute any third-party libraries or resources.
- **Deployment**: Deploy the application online. Ensure the live demo is functional and accessible for review.
- **Use of AI**: The use of coding assisstant tools is not prohibited, bu should be limited. Please add comments to identify lines or code blocks generated by AI. Your submission will be scanned by AI tools to detect code generated by AI.

---

## Submission Instructions

### 1. Repository Setup

- **Private Git Repository**: Create a private Git repository on a platform (e.g., GitHub, GitLab, Bitbucket). Provide your GitHub username if using GitHub for access sharing.
- **Branch Structure**: Use meaningful branch names for features. The main branch (e.g., `main` or `master`) should contain the final working version.

### 2. Project Structure

- Include all necessary files and folders such as `src`, `public`, `styles`, etc.
- Organize the project for ease of review.

### 3. README File

Include a detailed `README.md` file at the root of your repository with:

- **Project Overview**: A brief description of the project and its features.
- **Setup Instructions**: Steps to set up and run the project locally, including dependencies.
- **Features**: A detailed description of implemented features and any additional ones.
- **Known Issues**: Any limitations or unresolved issues.
- **Future Improvements (optional)**: Suggestions for additional features or improvements.

### 4. Demo and Documentation

- **Live Demo (Mandatory)**: Deploy the app using a platform (e.g., Firebase, Vercel, Netlify, GitHub Pages). Provide the live demo link in the README.
- **Video Presentation (Optional)**: Include a video walkthrough explaining features and design decisions (e.g., YouTube or Vimeo).

### 5. Code Quality

- Write clean, well-organized code following best practices.
- Add comments to explain complex logic and decisions.

### 6. Submission Deadline

- Submit the project repository before the specified deadline. Late submissions require prior approval.

### 7. Access and Sharing

- Add designated reviewers to your private repository with read access.
- Provide any necessary credentials (e.g., demo accounts, passwords) for app access.

### 8. Contact Information

- Include your contact details (email or phone) in the README or submission message for clarifications or discussions.
