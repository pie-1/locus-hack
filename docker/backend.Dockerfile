FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
# Copy the env file to the container root
# COPY .env .env


EXPOSE 4000
CMD ["npm", "start"]
