import swaggerAutogen from 'swagger-autogen';

const doc = {
    info: {
        title: 'Auth Backend API',
        description: 'Auto-generated API documentation',
    },
    host: 'localhost:3000',
    schemes: ['http'],
};

const outputFile = './swagger-output.json';
const endpointsFiles = ['./src/app.ts']; // Add your route file(s) here

swaggerAutogen(outputFile, endpointsFiles, doc);