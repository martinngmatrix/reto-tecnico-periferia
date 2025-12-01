# CCDS - Sistema de Telemetría y Gestión de Incidentes

Sistema distribuido basado en microservicios para procesamiento de telemetría vehicular, evaluación de reglas y gestión de incidentes.

## 📋 Prerequisitos

Antes de comenzar, asegúrate de tener instalado lo siguiente:

- **Node.js** (v18 o superior)
- **npm** (v8 o superior)
- **Docker** y Docker Compose
- **LocalStack** (para emulación de servicios AWS)
- **Serverless Framework** v4.0
- **AWS CLI** v2
- **PostgreSQL** (puede ser local o en Docker)

### Instalación de herramientas globales

```bash
# Instalar Serverless Framework 4.0
npm install -g serverless@4.0

# Instalar AWS CLI (si no lo tienes)
# En Linux/Mac:
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# En Windows, descarga el instalador desde:
# https://awscli.amazonaws.com/AWSCLIV2.msi
```

## 🚀 Configuración Inicial

### 1. Clonar el repositorio

```bash
git clone <url-del-repositorio>
cd <nombre-del-proyecto>
```

### 2. Instalar dependencias en cada microservicio

```bash
# Instalar dependencias en cada proyecto
cd telemetry-api && npm i && cd ..
cd telemetry-processor && npm i && cd ..
cd rules-service && npm i && cd ..
cd notification-service && npm i && cd ..
cd incident-service && npm i && cd ..
```

### 3. Iniciar LocalStack con Docker

```bash
# Iniciar LocalStack (asegúrate de tener Docker corriendo)
docker run -d \
  --name localstack \
  -p 4566:4566 \
  -p 4571:4571 \
  -e SERVICES=sqs,sns,events,lambda \
  -e DEBUG=1 \
  localstack/localstack
```

### 4. Crear la base de datos PostgreSQL

```bash
# Conectarse a PostgreSQL y crear la base de datos
psql -U postgres -c "CREATE DATABASE ccds;"
```

### 5. Crear infraestructura en LocalStack

Ejecuta el siguiente script para crear todos los recursos necesarios en LocalStack:

```bash
# Crear SQS Queue
aws --endpoint-url=http://localhost:4566 sqs create-queue \
  --queue-name telemetry-queue \
  --region us-east-1 \
  --no-sign-request

# Crear SNS Topic
aws --endpoint-url=http://localhost:4566 sns create-topic \
  --name ccds-notifications \
  --region us-east-1 \
  --no-sign-request

# Crear Event Bus
aws --endpoint-url=http://localhost:4566 events create-event-bus \
  --name ccds-bus \
  --region us-east-1 \
  --no-sign-request
```

Guarda el siguiente script como `setup-eventbridge.sh` y ejecútalo:

```bash
#!/bin/bash
REGION="us-east-1"
EVENT_BUS_NAME="ccds-bus"
ENDPOINT="http://localhost:4566"
ACCOUNT_ID="000000000000"

echo "1. Asegurando que el Event Bus ($EVENT_BUS_NAME) exista..."
aws events create-event-bus \
  --name $EVENT_BUS_NAME \
  --endpoint-url=$ENDPOINT

RULE_NAME_1="rules-service-telemetry-rule"
LAMBDA_NAME_1="rules-service-local-evaluate"

echo "2. Creando la regla para rules-service ($RULE_NAME_1)..."
aws events put-rule \
  --name $RULE_NAME_1 \
  --event-pattern '{"detail-type": ["telemetry.processed"], "source": ["ccds.telemetry"]}' \
  --event-bus-name $EVENT_BUS_NAME \
  --endpoint-url=$ENDPOINT

echo "3. Añadiendo target (rules-service) y otorgando permisos..."
aws events put-targets \
  --rule $RULE_NAME_1 \
  --event-bus-name $EVENT_BUS_NAME \
  --targets "Id=1,Arn=arn:aws:lambda:$REGION:$ACCOUNT_ID:function:$LAMBDA_NAME_1" \
  --endpoint-url=$ENDPOINT

aws lambda add-permission \
  --function-name $LAMBDA_NAME_1 \
  --statement-id "$RULE_NAME_1-Permission" \
  --action "lambda:InvokeFunction" \
  --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$ACCOUNT_ID:rule/$EVENT_BUS_NAME/$RULE_NAME_1" \
  --endpoint-url=$ENDPOINT

RULE_NAME_2="incident-service-incident-rule"
LAMBDA_NAME_2="incident-service-local-create"

echo "4. Creando la regla para incident-service ($RULE_NAME_2)..."
aws events put-rule \
  --name $RULE_NAME_2 \
  --event-pattern '{"detail-type": ["incident.detected"], "source": ["ccds.rules"]}' \
  --event-bus-name $EVENT_BUS_NAME \
  --endpoint-url=$ENDPOINT

echo "5. Añadiendo target (incident-service) y otorgando permisos..."
aws events put-targets \
  --rule $RULE_NAME_2 \
  --event-bus-name $EVENT_BUS_NAME \
  --targets "Id=1,Arn=arn:aws:lambda:$REGION:$ACCOUNT_ID:function:$LAMBDA_NAME_2" \
  --endpoint-url=$ENDPOINT

aws lambda add-permission \
  --function-name $LAMBDA_NAME_2 \
  --statement-id "$RULE_NAME_2-Permission" \
  --action "lambda:InvokeFunction" \
  --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$ACCOUNT_ID:rule/$EVENT_BUS_NAME/$RULE_NAME_2" \
  --endpoint-url=$ENDPOINT

RULE_NAME_3="notification-service-created-rule"
LAMBDA_NAME_3="notification-service-local-notify"

echo "6. Creando la regla para notification-service ($RULE_NAME_3)..."
aws events put-rule \
  --name $RULE_NAME_3 \
  --event-pattern '{"detail-type": ["incident.created"], "source": ["ccds.incident"]}' \
  --event-bus-name $EVENT_BUS_NAME \
  --endpoint-url=$ENDPOINT

echo "7. Añadiendo target (notification-service) y otorgando permisos..."
aws events put-targets \
  --rule $RULE_NAME_3 \
  --event-bus-name $EVENT_BUS_NAME \
  --targets "Id=1,Arn=arn:aws:lambda:$REGION:$ACCOUNT_ID:function:$LAMBDA_NAME_3" \
  --endpoint-url=$ENDPOINT

aws lambda add-permission \
  --function-name $LAMBDA_NAME_3 \
  --statement-id "$RULE_NAME_3-Permission" \
  --action "lambda:InvokeFunction" \
  --principal events.amazonaws.com \
  --source-arn "arn:aws:events:$REGION:$ACCOUNT_ID:rule/$EVENT_BUS_NAME/$RULE_NAME_3" \
  --endpoint-url=$ENDPOINT

echo "✅ Proceso de creación de reglas completado."
```

Ejecuta el script:

```bash
chmod +x setup-eventbridge.sh
./setup-eventbridge.sh
```

## 🔧 Desplegar Servicios

### 1. Iniciar telemetry-api con Serverless Offline

```bash
cd telemetry-api
serverless offline start
```

Este servicio quedará corriendo en `http://localhost:3000`

### 2. Desplegar los demás servicios en LocalStack

En terminales separadas, ejecuta:

```bash
# Terminal 2: Telemetry Processor
cd telemetry-processor
serverless deploy --stage local

# Terminal 3: Rules Service
cd rules-service
serverless deploy --stage local

# Terminal 4: Notification Service
cd notification-service
serverless deploy --stage local

# Terminal 5: Incident Service
cd incident-service
serverless deploy --stage local
```

## 🧪 Prueba del Sistema

Una vez todos los servicios estén desplegados, prueba el flujo completo con:

```bash
curl --location 'http://localhost:3000/local/telemetry' \
--header 'Content-Type: application/json' \
--data '{
    "vehicleId": "dd4109e6-0678-4b97-a2d5-ee91c32922e8",
    "timestamp": "2025-11-30T14:00:00Z",
    "speed": 150,
    "acceleration": -3,
    "latitude": -13.1,
    "longitude": -78.34,
    "heading": 85,
    "load": 2500
}'
```

### Respuesta esperada

Si todo funciona correctamente, deberías recibir una respuesta exitosa y ver logs en cada servicio procesando el evento.

## 📊 Arquitectura

- **telemetry-api**: API REST para recibir datos de telemetría
- **telemetry-processor**: Procesamiento de datos de telemetría
- **rules-service**: Evaluación de reglas de negocio
- **incident-service**: Creación y gestión de incidentes
- **notification-service**: Envío de notificaciones