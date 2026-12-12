# Technology stack

Cross-platform mobile app with custom authentication, financial management and
(later) AI features. These decisions are final; propose changes before making them.

## Mobile app

| Component | Technology | Status |
|---|---|---|
| Framework | React Native | ✅ in use |
| Development platform | Expo (SDK 58) | ✅ in use |
| Language | TypeScript | ✅ in use |
| Navigation | Expo Router | ✅ in use |
| UI styling | React Native StyleSheet | ✅ in use |
| Gradients | Expo Linear Gradient | ✅ in use |
| Charts | React Native SVG | ✅ in use |
| Icons | Expo Vector Icons (UI) + phosphor-react-native (category icons, duotone) | ✅ in use |
| Animations | React Native Reanimated | ✅ in use |
| Haptic feedback | Expo Haptics | ✅ in use |
| Gestures | React Native Gesture Handler | ⏳ planned (installed) |
| Lottie animations | lottie-react-native | ⏳ planned |
| API communication | Axios | ✅ in use |
| Secure token storage | Expo SecureStore | ✅ in use |

## Backend

| Component | Technology | Status |
|---|---|---|
| Framework | Python FastAPI | ✅ in use |
| Language | Python 3.12 | ✅ in use |
| Validation | Pydantic | ✅ in use |
| ORM | SQLAlchemy 2.x (async, asyncpg) | ✅ in use |
| Database migrations | Alembic | ✅ in use |
| Password hashing | Argon2id (argon2-cffi) | ✅ in use |
| Authentication | Custom JWT | ✅ in use |
| JWT library | PyJWT | ✅ in use |

## Database

| Component | Technology | Status |
|---|---|---|
| Database | PostgreSQL 17 | ✅ in use |
| Local deployment | Docker Compose | ✅ in use |
| Production database | Azure Database for PostgreSQL Flexible Server | ⏳ planned |

## Cloud and infrastructure (all planned)

| Component | Technology |
|---|---|
| Cloud provider | Microsoft Azure |
| Backend hosting | Azure Container Apps |
| Container registry | Azure Container Registry |
| File storage | Azure Blob Storage |
| Secrets | Azure Key Vault |
| Monitoring | Azure Monitor |
| Application monitoring | Application Insights |
| Infrastructure as Code | Terraform |

## CI/CD and development

| Component | Technology | Status |
|---|---|---|
| Source control | Git | ✅ |
| Repository | GitHub | ✅ |
| CI/CD | GitHub Actions | ✅ checks on every PR (`.github/workflows/ci.yml`); deploys ⏳ planned |
| Azure auth for pipelines | OIDC | ⏳ planned |
| Containerization | Docker | ✅ |
| API documentation | FastAPI Swagger UI (`/docs`) | ✅ |

## Future AI capabilities

| Component | Technology |
|---|---|
| AI chatbot | Microsoft Foundry |
| LLM integration | Function calling |
| Receipt scanning | Azure AI Document Intelligence |
| Background processing | Azure Functions |

## Authentication decision

We build our own email/password authentication inside FastAPI. We do **not** use
Firebase or Microsoft Entra External ID.

- Passwords are hashed with **Argon2id**.
- **Access tokens** are short-lived JWTs (15 minutes, HS256, PyJWT).
- **Refresh tokens** are opaque random strings stored only as SHA-256 hashes. They
  **rotate** on every use, and reusing an old one revokes the whole session.
