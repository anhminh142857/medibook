$env:SPRING_DATASOURCE_URL = "jdbc:mysql://localhost:3306/medibook_test"
$env:MEDIBOOK_AI_ENABLED = "true"
$env:MEDIBOOK_MAIL_ENABLED = "true"
$env:MEDIBOOK_MAIL_USERNAME = "***"
$env:MEDIBOOK_MAIL_APP_PASSWORD = "***"
$env:MEDIBOOK_VNPAY_TMN_CODE = "***"
$env:MEDIBOOK_VNPAY_HASH_SECRET = "***"
.\mvnw.cmd spring-boot:run