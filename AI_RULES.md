# AI Development Rules for This Project

This document outlines the rules and conventions for the AI assistant to follow when developing this application. The goal is to maintain code quality, consistency, and predictability.

## Tech Stack Overview

This project is built with a modern, type-safe, and efficient technology stack:

- **Framework**: [React](https://react.dev/) with [Vite](https://vitejs.dev/) for a fast development experience.
- **Language**: [TypeScript](https://www.typescriptlang.org/) for static typing and improved code quality.
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/) for a collection of beautifully designed, accessible, and composable components built on Radix UI.
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) for a utility-first CSS framework that enables rapid UI development.
- **Routing**: [React Router](https://reactrouter.com/) for declarative, client-side routing.
- **Server State**: [TanStack Query](https://tanstack.com/query/latest) (React Query) for fetching, caching, and synchronizing server state.
- **Forms**: [React Hook Form](https://react-hook-form.com/) for performant and flexible form handling, paired with [Zod](https://zod.dev/) for schema validation.
- **Icons**: [Lucide React](https://lucide.dev/) for a comprehensive and consistent set of icons.
- **Notifications**: A combination of `sonner` and the built-in `shadcn/ui` toast system.

## Library Usage and Conventions

To ensure consistency, adhere to the following rules when implementing new features or modifying existing code.

### 1. UI and Styling

- **Component Library**: **Exclusively use `shadcn/ui` components.** Do not introduce any other UI libraries (e.g., Material UI, Ant Design, Chakra UI).
- **Custom Components**: If a required component is not available in `shadcn/ui`, create a new component in `src/components/`. Style it with Tailwind CSS and follow the existing project's architectural patterns.
- **Styling**: **Use Tailwind CSS utility classes for all styling.** Avoid writing custom CSS in `.css` files. The `src/index.css` file is reserved for defining global CSS variables and base styles only.

### 2. State Management

- **Server State**: For any data that is fetched, cached, or mutated from an API or external source, **always use TanStack Query (`@tanstack/react-query`)**.
- **Global Client State**: For application-wide state that is not tied to a server (e.g., authentication status, theme), **use the React Context API**. Create new contexts in the `src/contexts/` directory.
- **Local Component State**: For state that is confined to a single component or a small group of related components, **use the built-in React hooks `useState` and `useReducer`**.

### 3. Forms

- **Form Logic**: **Use `react-hook-form` for managing all forms.** This includes handling state, validation, and submission.
- **Validation**: **Use `zod` to define validation schemas** for all forms and integrate them with `react-hook-form` via `@hookform/resolvers`.

### 4. Routing

- **Navigation**: **Use `react-router-dom` for all routing and navigation.**
- **Route Definitions**: All application routes must be defined within the `<Routes>` component in `src/App.tsx`.

### 5. Icons

- **Icon Set**: **Only use icons from the `lucide-react` library.** This ensures visual consistency across the application.

### 6. Notifications

- **Toasts**: The project uses two toast libraries. Use them as follows:
    - **`sonner`**: Use for simple, non-critical feedback to the user (e.g., "Profile updated successfully"). These are less intrusive.
    - **`shadcn/ui` Toasts (`useToast`)**: Use for more important notifications that may require user action or convey critical information (e.g., error messages, warnings).

### 7. File Structure

- **`src/pages`**: Contains top-level components that correspond to a specific route (e.g., `Dashboard.tsx`, `Login.tsx`).
- **`src/components`**: Contains reusable UI components used across the application. `src/components/ui` is for `shadcn/ui` components.
- **`src/hooks`**: Contains custom React hooks (e.g., `use-mobile.tsx`).
- **`src/lib`**: Contains utility functions, library configurations, and constants (e.g., `utils.ts`, `hierarchy.ts`).
- **`src/contexts`**: Contains React Context providers for global state management.
- **`src/types`**: Contains TypeScript type and interface definitions.