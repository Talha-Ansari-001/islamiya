-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: islamiya_school_db
-- ------------------------------------------------------
-- Server version	5.5.5-10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `academic_enrollments`
--

DROP TABLE IF EXISTS `academic_enrollments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `academic_enrollments` (
  `enrollment_id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `academic_year` varchar(10) NOT NULL,
  `std` enum('Jr. KG','Sr. KG','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th') NOT NULL,
  `division` enum('A','B','C','D') NOT NULL,
  `roll_no` int(11) NOT NULL,
  `status` enum('Active','Promoted','Retained','Left') DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`enrollment_id`),
  UNIQUE KEY `uq_student_year` (`student_id`,`academic_year`),
  UNIQUE KEY `uq_class_roll` (`academic_year`,`std`,`division`,`roll_no`),
  KEY `idx_class_lookup` (`academic_year`,`std`,`division`),
  CONSTRAINT `academic_enrollments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=124 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academic_enrollments`
--

LOCK TABLES `academic_enrollments` WRITE;
/*!40000 ALTER TABLE `academic_enrollments` DISABLE KEYS */;
INSERT INTO `academic_enrollments` VALUES (1,1,'2026-2027','1st','A',1,'Active','2026-10-01 16:50:59'),(2,3,'2026-2027','1st','A',2,'Active','2026-10-01 16:53:51'),(3,4,'2026-2027','1st','A',3,'Active','2026-10-01 16:56:37'),(4,5,'2026-2027','Jr. KG','A',1,'Active','2026-10-08 07:58:32'),(5,6,'2026-2027','Jr. KG','A',2,'Active','2026-10-08 07:58:32'),(6,7,'2026-2027','Jr. KG','A',3,'Active','2026-10-08 07:58:32'),(7,8,'2026-2027','Jr. KG','A',4,'Active','2026-10-08 07:58:32'),(8,9,'2026-2027','Jr. KG','A',5,'Active','2026-10-08 07:58:32'),(9,10,'2026-2027','Jr. KG','A',6,'Active','2026-10-08 07:58:32'),(10,11,'2026-2027','Jr. KG','A',7,'Active','2026-10-08 07:58:32'),(11,12,'2026-2027','Jr. KG','A',8,'Active','2026-10-08 07:58:32'),(12,13,'2026-2027','Jr. KG','A',9,'Active','2026-10-08 07:58:32'),(13,14,'2026-2027','Jr. KG','A',10,'Active','2026-10-08 07:58:32'),(14,15,'2026-2027','Sr. KG','A',1,'Active','2026-10-08 07:58:32'),(15,16,'2026-2027','Sr. KG','A',2,'Active','2026-10-08 07:58:32'),(16,17,'2026-2027','Sr. KG','A',3,'Active','2026-10-08 07:58:32'),(17,18,'2026-2027','Sr. KG','A',4,'Active','2026-10-08 07:58:32'),(18,19,'2026-2027','Sr. KG','A',5,'Active','2026-10-08 07:58:32'),(19,20,'2026-2027','Sr. KG','A',6,'Active','2026-10-08 07:58:32'),(20,21,'2026-2027','Sr. KG','A',7,'Active','2026-10-08 07:58:32'),(21,22,'2026-2027','Sr. KG','A',8,'Active','2026-10-08 07:58:32'),(22,23,'2026-2027','Sr. KG','A',9,'Active','2026-10-08 07:58:32'),(23,24,'2026-2027','Sr. KG','A',10,'Active','2026-10-08 07:58:32'),(27,28,'2026-2027','1st','A',4,'Active','2026-10-08 07:58:32'),(28,29,'2026-2027','1st','A',5,'Active','2026-10-08 07:58:32'),(29,30,'2026-2027','1st','A',6,'Active','2026-10-08 07:58:32'),(30,31,'2026-2027','1st','A',7,'Active','2026-10-08 07:58:32'),(31,32,'2026-2027','1st','A',8,'Active','2026-10-08 07:58:32'),(32,33,'2026-2027','1st','A',9,'Active','2026-10-08 07:58:32'),(33,34,'2026-2027','1st','A',10,'Active','2026-10-08 07:58:32'),(34,35,'2026-2027','2nd','A',1,'Active','2026-10-08 07:58:32'),(35,36,'2026-2027','2nd','A',2,'Active','2026-10-08 07:58:32'),(36,37,'2026-2027','2nd','A',3,'Active','2026-10-08 07:58:32'),(37,38,'2026-2027','2nd','A',4,'Active','2026-10-08 07:58:32'),(38,39,'2026-2027','2nd','A',5,'Active','2026-10-08 07:58:32'),(39,40,'2026-2027','2nd','A',6,'Active','2026-10-08 07:58:32'),(40,41,'2026-2027','2nd','A',7,'Active','2026-10-08 07:58:32'),(41,42,'2026-2027','2nd','A',8,'Active','2026-10-08 07:58:32'),(42,43,'2026-2027','2nd','A',9,'Active','2026-10-08 07:58:32'),(43,44,'2026-2027','2nd','A',10,'Active','2026-10-08 07:58:32'),(44,45,'2026-2027','3rd','A',1,'Active','2026-10-08 07:58:32'),(45,46,'2026-2027','3rd','A',2,'Active','2026-10-08 07:58:32'),(46,47,'2026-2027','3rd','A',3,'Active','2026-10-08 07:58:32'),(47,48,'2026-2027','3rd','A',4,'Active','2026-10-08 07:58:32'),(48,49,'2026-2027','3rd','A',5,'Active','2026-10-08 07:58:32'),(49,50,'2026-2027','3rd','A',6,'Active','2026-10-08 07:58:32'),(50,51,'2026-2027','3rd','A',7,'Active','2026-10-08 07:58:32'),(51,52,'2026-2027','3rd','A',8,'Active','2026-10-08 07:58:32'),(52,53,'2026-2027','3rd','A',9,'Active','2026-10-08 07:58:32'),(53,54,'2026-2027','3rd','A',10,'Active','2026-10-08 07:58:32'),(54,55,'2026-2027','4th','A',1,'Active','2026-10-08 07:58:32'),(55,56,'2026-2027','4th','A',2,'Active','2026-10-08 07:58:32'),(56,57,'2026-2027','4th','A',3,'Active','2026-10-08 07:58:32'),(57,58,'2026-2027','4th','A',4,'Active','2026-10-08 07:58:32'),(58,59,'2026-2027','4th','A',5,'Active','2026-10-08 07:58:32'),(59,60,'2026-2027','4th','A',6,'Active','2026-10-08 07:58:32'),(60,61,'2026-2027','4th','A',7,'Active','2026-10-08 07:58:32'),(61,62,'2026-2027','4th','A',8,'Active','2026-10-08 07:58:32'),(62,63,'2026-2027','4th','A',9,'Active','2026-10-08 07:58:32'),(63,64,'2026-2027','4th','A',10,'Active','2026-10-08 07:58:32'),(64,65,'2026-2027','5th','A',1,'Active','2026-10-08 07:58:32'),(65,66,'2026-2027','5th','A',2,'Active','2026-10-08 07:58:32'),(66,67,'2026-2027','5th','A',3,'Active','2026-10-08 07:58:32'),(67,68,'2026-2027','5th','A',4,'Active','2026-10-08 07:58:32'),(68,69,'2026-2027','5th','A',5,'Active','2026-10-08 07:58:32'),(69,70,'2026-2027','5th','A',6,'Active','2026-10-08 07:58:32'),(70,71,'2026-2027','5th','A',7,'Active','2026-10-08 07:58:32'),(71,72,'2026-2027','5th','A',8,'Active','2026-10-08 07:58:32'),(72,73,'2026-2027','5th','A',9,'Active','2026-10-08 07:58:32'),(73,74,'2026-2027','5th','A',10,'Active','2026-10-08 07:58:32'),(74,75,'2026-2027','6th','A',1,'Active','2026-10-08 07:58:32'),(75,76,'2026-2027','6th','A',2,'Active','2026-10-08 07:58:32'),(76,77,'2026-2027','6th','A',3,'Active','2026-10-08 07:58:32'),(77,78,'2026-2027','6th','A',4,'Active','2026-10-08 07:58:32'),(78,79,'2026-2027','6th','A',5,'Active','2026-10-08 07:58:32'),(79,80,'2026-2027','6th','A',6,'Active','2026-10-08 07:58:32'),(80,81,'2026-2027','6th','A',7,'Active','2026-10-08 07:58:32'),(81,82,'2026-2027','6th','A',8,'Active','2026-10-08 07:58:32'),(82,83,'2026-2027','6th','A',9,'Active','2026-10-08 07:58:32'),(83,84,'2026-2027','6th','A',10,'Active','2026-10-08 07:58:32'),(84,85,'2026-2027','7th','A',1,'Active','2026-10-08 07:58:32'),(85,86,'2026-2027','7th','A',2,'Active','2026-10-08 07:58:32'),(86,87,'2026-2027','7th','A',3,'Active','2026-10-08 07:58:32'),(87,88,'2026-2027','7th','A',4,'Active','2026-10-08 07:58:32'),(88,89,'2026-2027','7th','A',5,'Active','2026-10-08 07:58:32'),(89,90,'2026-2027','7th','A',6,'Active','2026-10-08 07:58:32'),(90,91,'2026-2027','7th','A',7,'Active','2026-10-08 07:58:32'),(91,92,'2026-2027','7th','A',8,'Active','2026-10-08 07:58:32'),(92,93,'2026-2027','7th','A',9,'Active','2026-10-08 07:58:32'),(93,94,'2026-2027','7th','A',10,'Active','2026-10-08 07:58:32'),(94,95,'2026-2027','8th','A',1,'Active','2026-10-08 07:58:32'),(95,96,'2026-2027','8th','A',2,'Active','2026-10-08 07:58:32'),(96,97,'2026-2027','8th','A',3,'Active','2026-10-08 07:58:32'),(97,98,'2026-2027','8th','A',4,'Active','2026-10-08 07:58:32'),(98,99,'2026-2027','8th','A',5,'Active','2026-10-08 07:58:32'),(99,100,'2026-2027','8th','A',6,'Active','2026-10-08 07:58:32'),(100,101,'2026-2027','8th','A',7,'Active','2026-10-08 07:58:32'),(101,102,'2026-2027','8th','A',8,'Active','2026-10-08 07:58:32'),(102,103,'2026-2027','8th','A',9,'Active','2026-10-08 07:58:32'),(103,104,'2026-2027','8th','A',10,'Active','2026-10-08 07:58:32'),(104,105,'2026-2027','9th','A',1,'Active','2026-10-08 07:58:32'),(105,106,'2026-2027','9th','A',2,'Active','2026-10-08 07:58:32'),(106,107,'2026-2027','9th','A',3,'Active','2026-10-08 07:58:32'),(107,108,'2026-2027','9th','A',4,'Active','2026-10-08 07:58:32'),(108,109,'2026-2027','9th','A',5,'Active','2026-10-08 07:58:32'),(109,110,'2026-2027','9th','A',6,'Active','2026-10-08 07:58:32'),(110,111,'2026-2027','9th','A',7,'Active','2026-10-08 07:58:32'),(111,112,'2026-2027','9th','A',8,'Active','2026-10-08 07:58:32'),(112,113,'2026-2027','9th','A',9,'Active','2026-10-08 07:58:32'),(113,114,'2026-2027','9th','A',10,'Active','2026-10-08 07:58:32'),(114,115,'2026-2027','10th','A',1,'Active','2026-10-08 07:58:32'),(115,116,'2026-2027','10th','A',2,'Active','2026-10-08 07:58:32'),(116,117,'2026-2027','10th','A',3,'Active','2026-10-08 07:58:32'),(117,118,'2026-2027','10th','A',4,'Active','2026-10-08 07:58:32'),(118,119,'2026-2027','10th','A',5,'Active','2026-10-08 07:58:32'),(119,120,'2026-2027','10th','A',6,'Active','2026-10-08 07:58:32'),(120,121,'2026-2027','10th','A',7,'Active','2026-10-08 07:58:32'),(121,122,'2026-2027','10th','A',8,'Active','2026-10-08 07:58:32'),(122,123,'2026-2027','10th','A',9,'Active','2026-10-08 07:58:32'),(123,124,'2026-2027','10th','A',10,'Active','2026-10-08 07:58:32');
/*!40000 ALTER TABLE `academic_enrollments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_fee_structures`
--

DROP TABLE IF EXISTS `class_fee_structures`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_fee_structures` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `std` varchar(20) NOT NULL,
  `june` decimal(10,2) DEFAULT 0.00,
  `july` decimal(10,2) DEFAULT 0.00,
  `june_july` decimal(10,2) DEFAULT 0.00,
  `august` decimal(10,2) DEFAULT 0.00,
  `september` decimal(10,2) DEFAULT 0.00,
  `october` decimal(10,2) DEFAULT 0.00,
  `november` decimal(10,2) DEFAULT 0.00,
  `october_november` decimal(10,2) DEFAULT 0.00,
  `december` decimal(10,2) DEFAULT 0.00,
  `january_activity` decimal(10,2) DEFAULT 0.00,
  `february` decimal(10,2) DEFAULT 0.00,
  `march` decimal(10,2) DEFAULT 0.00,
  `april` decimal(10,2) DEFAULT 0.00,
  `march_april` decimal(10,2) DEFAULT 0.00,
  `may` decimal(10,2) DEFAULT 0.00,
  `total_base_fee` decimal(10,2) DEFAULT 0.00,
  `academic_year` varchar(20) DEFAULT '2026-2027',
  `january` decimal(10,2) DEFAULT 0.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_class_year` (`std`,`academic_year`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_fee_structures`
--

LOCK TABLES `class_fee_structures` WRITE;
/*!40000 ALTER TABLE `class_fee_structures` DISABLE KEYS */;
INSERT INTO `class_fee_structures` VALUES (1,'Jr. KG',765.00,765.00,1530.00,765.00,765.00,765.00,765.00,1530.00,765.00,1065.00,765.00,765.00,765.00,1530.00,725.00,9440.00,'2026-2027',1065.00),(2,'Sr. KG',800.00,800.00,1600.00,800.00,800.00,800.00,800.00,1600.00,800.00,1100.00,800.00,800.00,800.00,1600.00,760.00,9860.00,'2026-2027',1100.00),(3,'1st',830.00,830.00,1660.00,830.00,830.00,830.00,830.00,1660.00,830.00,1130.00,830.00,830.00,830.00,1660.00,830.00,10260.00,'2026-2027',1130.00),(4,'2nd',860.00,860.00,1720.00,860.00,860.00,860.00,860.00,1720.00,860.00,1160.00,860.00,860.00,860.00,1720.00,800.00,10560.00,'2026-2027',1160.00),(5,'3rd',880.00,880.00,1760.00,880.00,880.00,880.00,880.00,1760.00,880.00,1180.00,880.00,880.00,880.00,1760.00,860.00,10840.00,'2026-2027',1180.00),(6,'4th',890.00,890.00,1780.00,890.00,890.00,890.00,890.00,1780.00,890.00,1190.00,890.00,890.00,890.00,1780.00,890.00,10980.00,'2026-2027',1190.00),(7,'5th',920.00,920.00,1840.00,920.00,920.00,920.00,920.00,1840.00,920.00,1220.00,920.00,920.00,920.00,1840.00,920.00,11340.00,'2026-2027',1220.00),(8,'6th',940.00,940.00,1880.00,940.00,940.00,940.00,940.00,1880.00,940.00,1240.00,940.00,940.00,940.00,1880.00,920.00,11560.00,'2026-2027',1240.00),(9,'7th',950.00,950.00,1900.00,950.00,950.00,950.00,950.00,1900.00,950.00,1250.00,950.00,950.00,950.00,1900.00,930.00,11680.00,'2026-2027',1250.00),(10,'8th',1035.00,1035.00,2070.00,1035.00,1035.00,1035.00,1035.00,2070.00,1035.00,1335.00,1035.00,1035.00,1035.00,2070.00,1015.00,12700.00,'2026-2027',1335.00),(11,'9th',1100.00,1100.00,2200.00,1100.00,1100.00,1100.00,1100.00,2200.00,1100.00,1400.00,1100.00,1100.00,1100.00,2200.00,1100.00,13500.00,'2026-2027',1400.00),(12,'10th',1200.00,1200.00,2400.00,1200.00,1200.00,1200.00,1200.00,2400.00,1200.00,1200.00,1200.00,1200.00,1200.00,2400.00,1200.00,14400.00,'2026-2027',1200.00);
/*!40000 ALTER TABLE `class_fee_structures` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `exam_marks`
--

DROP TABLE IF EXISTS `exam_marks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exam_marks` (
  `mark_id` int(11) NOT NULL AUTO_INCREMENT,
  `enrollment_id` int(11) NOT NULL,
  `exam_id` int(11) NOT NULL,
  `subject_id` int(11) NOT NULL,
  `marks_obtained` decimal(5,2) DEFAULT 0.00,
  `is_absent` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`mark_id`),
  UNIQUE KEY `uq_student_exam_subject` (`enrollment_id`,`exam_id`,`subject_id`),
  KEY `exam_id` (`exam_id`),
  KEY `subject_id` (`subject_id`),
  CONSTRAINT `exam_marks_ibfk_1` FOREIGN KEY (`enrollment_id`) REFERENCES `academic_enrollments` (`enrollment_id`) ON DELETE CASCADE,
  CONSTRAINT `exam_marks_ibfk_2` FOREIGN KEY (`exam_id`) REFERENCES `examinations` (`exam_id`) ON DELETE CASCADE,
  CONSTRAINT `exam_marks_ibfk_3` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`subject_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exam_marks`
--

LOCK TABLES `exam_marks` WRITE;
/*!40000 ALTER TABLE `exam_marks` DISABLE KEYS */;
INSERT INTO `exam_marks` VALUES (3,1,1,13,95.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(4,1,1,14,95.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(5,1,1,15,95.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(6,1,1,16,95.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(7,1,1,17,95.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(8,1,1,18,95.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(9,2,1,13,65.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(10,2,1,14,65.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(11,2,1,15,65.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(12,2,1,16,65.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(13,2,1,17,65.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(14,2,1,18,65.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(15,3,1,13,30.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(16,3,1,14,30.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(17,3,1,15,30.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(18,3,1,16,30.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(19,3,1,17,30.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18'),(20,3,1,18,30.00,0,'2026-10-01 18:22:18','2026-10-01 18:22:18');
/*!40000 ALTER TABLE `exam_marks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `examinations`
--

DROP TABLE IF EXISTS `examinations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `examinations` (
  `exam_id` int(11) NOT NULL AUTO_INCREMENT,
  `exam_name` varchar(50) NOT NULL,
  `academic_year` varchar(10) NOT NULL,
  `std` enum('Jr. KG','Sr. KG','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th') NOT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`exam_id`),
  UNIQUE KEY `uq_exam_year_std` (`exam_name`,`academic_year`,`std`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `examinations`
--

LOCK TABLES `examinations` WRITE;
/*!40000 ALTER TABLE `examinations` DISABLE KEYS */;
INSERT INTO `examinations` VALUES (1,'Semester I','2026-2027','1st','2026-08-01','2026-10-10','2026-10-01 17:30:11'),(2,'Semester 1 Exam','2026-2027','Jr. KG','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(3,'Unit Test 1','2026-2027','Jr. KG','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(4,'Semester 2 Annual Exam','2026-2027','Jr. KG','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(5,'Semester 1 Exam','2026-2027','Sr. KG','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(6,'Unit Test 1','2026-2027','Sr. KG','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(7,'Semester 2 Annual Exam','2026-2027','Sr. KG','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(8,'Semester 1 Exam','2026-2027','1st','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(9,'Unit Test 1','2026-2027','1st','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(10,'Semester 2 Annual Exam','2026-2027','1st','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(11,'Semester 1 Exam','2026-2027','2nd','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(12,'Unit Test 1','2026-2027','2nd','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(13,'Semester 2 Annual Exam','2026-2027','2nd','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(14,'Semester 1 Exam','2026-2027','3rd','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(15,'Unit Test 1','2026-2027','3rd','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(16,'Semester 2 Annual Exam','2026-2027','3rd','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(17,'Semester 1 Exam','2026-2027','4th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(18,'Unit Test 1','2026-2027','4th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(19,'Semester 2 Annual Exam','2026-2027','4th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(20,'Semester 1 Exam','2026-2027','5th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(21,'Unit Test 1','2026-2027','5th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(22,'Semester 2 Annual Exam','2026-2027','5th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(23,'Semester 1 Exam','2026-2027','6th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(24,'Unit Test 1','2026-2027','6th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(25,'Semester 2 Annual Exam','2026-2027','6th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(26,'Semester 1 Exam','2026-2027','7th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(27,'Unit Test 1','2026-2027','7th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(28,'Semester 2 Annual Exam','2026-2027','7th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(29,'Semester 1 Exam','2026-2027','8th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(30,'Unit Test 1','2026-2027','8th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(31,'Semester 2 Annual Exam','2026-2027','8th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(32,'Semester 1 Exam','2026-2027','9th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(33,'Unit Test 1','2026-2027','9th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(34,'Semester 2 Annual Exam','2026-2027','9th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(35,'Semester 1 Exam','2026-2027','10th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(36,'Unit Test 1','2026-2027','10th','2026-10-10','2026-10-20','2026-10-08 07:58:32'),(37,'Semester 2 Annual Exam','2026-2027','10th','2026-10-10','2026-10-20','2026-10-08 07:58:32');
/*!40000 ALTER TABLE `examinations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fee_receipts`
--

DROP TABLE IF EXISTS `fee_receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `fee_receipts` (
  `receipt_id` int(11) NOT NULL AUTO_INCREMENT,
  `receipt_no` varchar(50) NOT NULL,
  `student_id` int(11) NOT NULL,
  `payment_date` date NOT NULL,
  `months_paid` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`months_paid`)),
  `amount_paid` decimal(10,2) NOT NULL,
  `previous_balance` decimal(10,2) NOT NULL,
  `remaining_balance` decimal(10,2) NOT NULL,
  `payment_mode` enum('Cash','UPI / Online','Cheque','Bank Transfer') DEFAULT 'Cash',
  `remarks` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `status` varchar(20) DEFAULT 'ACTIVE',
  `academic_year` varchar(20) DEFAULT '2026-2027',
  `previous_year_balance` decimal(10,2) NOT NULL DEFAULT 0.00,
  `previous_year_paid` decimal(10,2) NOT NULL DEFAULT 0.00,
  `previous_year_remaining` decimal(10,2) NOT NULL DEFAULT 0.00,
  `previous_year_label` varchar(60) DEFAULT NULL,
  `arrears_allocations` longtext DEFAULT NULL,
  PRIMARY KEY (`receipt_id`),
  UNIQUE KEY `receipt_no` (`receipt_no`),
  KEY `fk_fee_receipts_student` (`student_id`),
  CONSTRAINT `fk_fee_receipts_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fee_receipts`
--

LOCK TABLES `fee_receipts` WRITE;
/*!40000 ALTER TABLE `fee_receipts` DISABLE KEYS */;
INSERT INTO `fee_receipts` VALUES (3,'IES-RCP-2026-0001',1,'2026-10-19','[\"June / July\"]',1660.00,10260.00,8600.00,'Cash','First installment term 1','2026-10-19 07:42:14','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(4,'IES-RCP-2026-0002',1,'2026-10-22','[\"June\",\"July\"]',1660.00,10260.00,8600.00,'Cash',NULL,'2026-10-22 05:26:53','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(5,'IES-RCP-2026-0003',4,'2026-10-22','[\"June\"]',830.00,10260.00,9430.00,'Cash',NULL,'2026-10-22 05:27:26','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(6,'IES-RCP-2026-0004',3,'2026-10-22','[\"June\"]',830.00,10260.00,9430.00,'Cash',NULL,'2026-10-22 05:31:54','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(7,'IES-RCP-2026-0005',3,'2026-10-22','[\"July\"]',830.00,9430.00,8600.00,'Cash',NULL,'2026-10-22 05:41:52','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(8,'IES-RCP-2026-0006',3,'2026-10-22','[\"August\"]',830.00,8600.00,7770.00,'Cash',NULL,'2026-10-22 05:46:57','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(9,'IES-RCP-2026-0007',28,'2026-10-22','[\"June\"]',830.00,10260.00,9430.00,'Cash',NULL,'2026-10-22 06:52:49','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(10,'HMY-RCP-2026-0008',34,'2026-10-23','[\"June\"]',830.00,10260.00,9430.00,'Cash',NULL,'2026-10-23 15:49:18','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(11,'HMY-RCP-2026-0009',1,'2026-10-23','[\"August\",\"September\",\"October\",\"November\",\"December\",\"January\",\"February\",\"March\",\"April\",\"May\"]',8600.00,8600.00,0.00,'Cash',NULL,'2026-10-23 15:52:50','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(12,'HMY-RCP-2026-0010',3,'2026-10-24','[\"September\"]',880.00,7870.00,6990.00,'Cash',NULL,'2026-10-24 05:51:27','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(13,'HMY-RCP-2026-0011',28,'2026-10-24','[\"July\"]',880.00,9630.00,8750.00,'Cash',NULL,'2026-10-24 05:52:19','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(14,'HMY-RCP-2026-0012',31,'2026-10-24','[\"June\"]',880.00,10510.00,9630.00,'Cash',NULL,'2026-10-24 06:04:05','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(15,'HMY-RCP-2026-0013',31,'2026-10-24','[\"July\"]',880.00,9630.00,8750.00,'Cash',NULL,'2026-10-24 06:12:24','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(16,'HMY-RCP-2026-0014',29,'2026-10-24','[\"June\"]',880.00,10510.00,9630.00,'Cash',NULL,'2026-10-24 06:14:50','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(17,'HMY-RCP-2026-0015',33,'2026-10-24','[\"June\"]',880.00,10510.00,9630.00,'Cash',NULL,'2026-10-24 06:17:09','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(18,'HMY-RCP-2026-0016',29,'2026-10-24','[\"July\"]',880.00,9630.00,8750.00,'Cash',NULL,'2026-10-24 06:18:45','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(19,'HMY-RCP-2026-0017',28,'2026-10-24','[\"August\"]',880.00,8750.00,7870.00,'Cash',NULL,'2026-10-24 06:23:58','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(20,'HMY-RCP-2026-0018',31,'2026-10-24','[\"August\"]',880.00,8750.00,7870.00,'Cash',NULL,'2026-10-24 06:32:24','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(21,'HMY-RCP-2026-0019',29,'2026-10-24','[\"August\"]',880.00,8750.00,7870.00,'Cash',NULL,'2026-10-24 06:47:02','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(22,'HMY-RCP-2026-0020',34,'2026-10-24','[\"July\"]',880.00,9630.00,8750.00,'Cash',NULL,'2026-10-24 06:47:24','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(23,'HMY-RCP-2026-0021',30,'2026-10-24','[\"June\"]',880.00,10510.00,9630.00,'Cash',NULL,'2026-10-24 06:47:59','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(24,'HMY-RCP-2026-0022',34,'2026-10-24','[\"August\"]',880.00,8750.00,7870.00,'Cash',NULL,'2026-10-24 06:48:52','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(25,'HMY-RCP-2026-0023',29,'2026-10-24','[\"September\"]',880.00,7870.00,6990.00,'Cash',NULL,'2026-10-24 09:27:05','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(26,'HMY-RCP-2026-0024',4,'2026-10-24','[\"July\"]',880.00,9630.00,8750.00,'Cash',NULL,'2026-10-24 09:44:34','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(27,'HMY-RCP-2026-0025',33,'2026-10-24','[\"July\"]',880.00,9630.00,8750.00,'Cash',NULL,'2026-10-24 09:45:25','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(28,'HMY-RCP-2026-0026',32,'2026-10-24','[\"June\"]',880.00,10510.00,9630.00,'Cash',NULL,'2026-10-24 10:01:22','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(29,'HMY-RCP-2026-0027',28,'2026-10-24','[\"September\"]',880.00,7870.00,6990.00,'Cash',NULL,'2026-10-24 10:24:00','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL),(30,'HMY-RCP-2026-0028',28,'2026-10-24','[\"October\",\"November\",\"December\",\"January\"]',3670.00,6990.00,3320.00,'Cash',NULL,'2026-10-24 10:42:01','ACTIVE','2026-2027',0.00,0.00,0.00,NULL,NULL);
/*!40000 ALTER TABLE `fee_receipts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `report_card_summaries`
--

DROP TABLE IF EXISTS `report_card_summaries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `report_card_summaries` (
  `summary_id` int(11) NOT NULL AUTO_INCREMENT,
  `enrollment_id` int(11) NOT NULL,
  `exam_id` int(11) NOT NULL,
  `total_obtained` decimal(6,2) NOT NULL,
  `total_max` int(11) NOT NULL,
  `percentage` decimal(5,2) NOT NULL,
  `grade` varchar(5) NOT NULL,
  `result_status` enum('PASS','FAIL','WITHHELD','ATKT') DEFAULT 'PASS',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`summary_id`),
  UNIQUE KEY `uq_summary_enrollment_exam` (`enrollment_id`,`exam_id`),
  KEY `exam_id` (`exam_id`),
  CONSTRAINT `report_card_summaries_ibfk_1` FOREIGN KEY (`enrollment_id`) REFERENCES `academic_enrollments` (`enrollment_id`) ON DELETE CASCADE,
  CONSTRAINT `report_card_summaries_ibfk_2` FOREIGN KEY (`exam_id`) REFERENCES `examinations` (`exam_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `report_card_summaries`
--

LOCK TABLES `report_card_summaries` WRITE;
/*!40000 ALTER TABLE `report_card_summaries` DISABLE KEYS */;
INSERT INTO `report_card_summaries` VALUES (3,1,1,570.00,600,95.00,'A1','PASS','2026-10-01 18:22:18'),(4,2,1,390.00,600,65.00,'B2','PASS','2026-10-01 18:22:18'),(5,3,1,180.00,600,30.00,'F','FAIL','2026-10-01 18:22:18');
/*!40000 ALTER TABLE `report_card_summaries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_fee_ledgers`
--

DROP TABLE IF EXISTS `student_fee_ledgers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_fee_ledgers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `academic_year` varchar(20) DEFAULT '2026-2027',
  `june_july` decimal(10,2) DEFAULT 0.00,
  `august` decimal(10,2) DEFAULT 0.00,
  `september` decimal(10,2) DEFAULT 0.00,
  `october_november` decimal(10,2) DEFAULT 0.00,
  `december` decimal(10,2) DEFAULT 0.00,
  `january_activity` decimal(10,2) DEFAULT 0.00,
  `february` decimal(10,2) DEFAULT 0.00,
  `march_april` decimal(10,2) DEFAULT 0.00,
  `may` decimal(10,2) DEFAULT 0.00,
  `total_fee` decimal(10,2) DEFAULT 0.00,
  `compensation` decimal(10,2) DEFAULT 0.00,
  `net_payable` decimal(10,2) DEFAULT 0.00,
  `paid_amount` decimal(10,2) DEFAULT 0.00,
  `balance_amount` decimal(10,2) DEFAULT 0.00,
  `remarks` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_student_year` (`student_id`,`academic_year`),
  CONSTRAINT `fk_student_fees_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_fee_ledgers`
--

LOCK TABLES `student_fee_ledgers` WRITE;
/*!40000 ALTER TABLE `student_fee_ledgers` DISABLE KEYS */;
INSERT INTO `student_fee_ledgers` VALUES (1,1,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,1660.00,8600.00,NULL,'2026-10-15 17:35:11','2026-10-19 07:42:14'),(2,3,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(3,4,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(4,28,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(5,29,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(6,30,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(7,31,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(8,32,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(9,33,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(10,34,'2026-2027',1660.00,830.00,830.00,1660.00,830.00,1130.00,830.00,1660.00,830.00,10260.00,0.00,10260.00,0.00,10260.00,NULL,'2026-10-15 17:35:11','2026-10-15 17:35:11'),(11,38,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 09:09:46','2026-10-19 09:09:46'),(12,35,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 09:12:33','2026-10-19 09:12:33'),(13,36,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(14,37,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(15,39,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(16,40,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(17,41,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(18,42,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(19,43,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01'),(20,44,'2026-2027',1720.00,860.00,860.00,1720.00,860.00,1160.00,860.00,1720.00,800.00,10560.00,0.00,10560.00,0.00,10560.00,NULL,'2026-10-19 17:59:01','2026-10-19 17:59:01');
/*!40000 ALTER TABLE `student_fee_ledgers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_fee_schedules`
--

DROP TABLE IF EXISTS `student_fee_schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_fee_schedules` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `academic_year` varchar(20) DEFAULT '2026-2027',
  `june` decimal(10,2) DEFAULT 0.00,
  `july` decimal(10,2) DEFAULT 0.00,
  `august` decimal(10,2) DEFAULT 0.00,
  `september` decimal(10,2) DEFAULT 0.00,
  `october` decimal(10,2) DEFAULT 0.00,
  `november` decimal(10,2) DEFAULT 0.00,
  `december` decimal(10,2) DEFAULT 0.00,
  `january` decimal(10,2) DEFAULT 0.00,
  `february` decimal(10,2) DEFAULT 0.00,
  `march` decimal(10,2) DEFAULT 0.00,
  `april` decimal(10,2) DEFAULT 0.00,
  `may` decimal(10,2) DEFAULT 0.00,
  `fine_flags` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`fine_flags`)),
  `total_fee` decimal(10,2) DEFAULT 0.00,
  `compensation` decimal(10,2) DEFAULT 0.00,
  `net_payable` decimal(10,2) DEFAULT 0.00,
  `paid_amount` decimal(10,2) DEFAULT 0.00,
  `balance_amount` decimal(10,2) DEFAULT 0.00,
  `remarks` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_student_year_schedule` (`student_id`,`academic_year`),
  CONSTRAINT `fk_sfs_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_fee_schedules`
--

LOCK TABLES `student_fee_schedules` WRITE;
/*!40000 ALTER TABLE `student_fee_schedules` DISABLE KEYS */;
INSERT INTO `student_fee_schedules` VALUES (1,1,'2026-2027',830.00,830.00,830.00,830.00,830.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,NULL,10260.00,0.00,10260.00,10260.00,0.00,NULL,'2026-10-22 05:26:44','2026-10-23 15:52:50'),(2,3,'2026-2027',830.00,830.00,830.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"september\":true,\"october\":true}',10360.00,0.00,10360.00,3370.00,6990.00,NULL,'2026-10-22 05:26:44','2026-10-24 05:51:27'),(3,4,'2026-2027',830.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10460.00,0.00,10460.00,1710.00,8750.00,NULL,'2026-10-22 05:26:44','2026-10-24 09:44:34'),(4,28,'2026-2027',830.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10460.00,0.00,10460.00,7140.00,3320.00,NULL,'2026-10-22 05:26:44','2026-10-24 10:42:01'),(5,29,'2026-2027',880.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"june\":true,\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10510.00,0.00,10510.00,3520.00,6990.00,NULL,'2026-10-22 05:26:44','2026-10-24 09:27:05'),(6,30,'2026-2027',880.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"june\":true,\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10510.00,0.00,10510.00,880.00,9630.00,NULL,'2026-10-22 05:26:44','2026-10-24 06:47:59'),(7,31,'2026-2027',880.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"june\":true,\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10510.00,0.00,10510.00,2640.00,7870.00,NULL,'2026-10-22 05:26:44','2026-10-24 06:32:24'),(8,32,'2026-2027',880.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"june\":true,\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10510.00,0.00,10510.00,880.00,9630.00,NULL,'2026-10-22 05:26:44','2026-10-24 10:01:22'),(9,33,'2026-2027',880.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"june\":true,\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10510.00,0.00,10510.00,1760.00,8750.00,NULL,'2026-10-22 05:26:44','2026-10-24 09:45:25'),(10,34,'2026-2027',830.00,880.00,880.00,880.00,880.00,830.00,830.00,1130.00,830.00,830.00,830.00,830.00,'{\"july\":true,\"august\":true,\"september\":true,\"october\":true}',10460.00,0.00,10460.00,2590.00,7870.00,NULL,'2026-10-22 05:26:44','2026-10-24 06:48:52');
/*!40000 ALTER TABLE `student_fee_schedules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_marks`
--

DROP TABLE IF EXISTS `student_marks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_marks` (
  `mark_id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `exam_id` int(11) NOT NULL,
  `subject_id` int(11) NOT NULL,
  `marks_obtained` decimal(5,2) DEFAULT 0.00,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`mark_id`),
  UNIQUE KEY `uq_student_exam_subject` (`student_id`,`exam_id`,`subject_id`),
  KEY `subject_id` (`subject_id`),
  CONSTRAINT `student_marks_ibfk_1` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`subject_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_marks`
--

LOCK TABLES `student_marks` WRITE;
/*!40000 ALTER TABLE `student_marks` DISABLE KEYS */;
INSERT INTO `student_marks` VALUES (3,1,1,13,95.00,'2026-10-01 18:22:18'),(4,1,1,14,95.00,'2026-10-01 18:22:18'),(5,1,1,15,95.00,'2026-10-01 18:22:18'),(6,1,1,16,95.00,'2026-10-01 18:22:18'),(7,1,1,17,95.00,'2026-10-01 18:22:18'),(8,1,1,18,95.00,'2026-10-01 18:22:18'),(9,3,1,13,65.00,'2026-10-01 18:22:18'),(10,3,1,14,65.00,'2026-10-01 18:22:18'),(11,3,1,15,65.00,'2026-10-01 18:22:18'),(12,3,1,16,65.00,'2026-10-01 18:22:18'),(13,3,1,17,65.00,'2026-10-01 18:22:18'),(14,3,1,18,65.00,'2026-10-01 18:22:18'),(15,4,1,13,30.00,'2026-10-01 18:22:18'),(16,4,1,14,30.00,'2026-10-01 18:22:18'),(17,4,1,15,30.00,'2026-10-01 18:22:18'),(18,4,1,16,30.00,'2026-10-01 18:22:18'),(19,4,1,17,30.00,'2026-10-01 18:22:18'),(20,4,1,18,30.00,'2026-10-01 18:22:18');
/*!40000 ALTER TABLE `student_marks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `students`
--

DROP TABLE IF EXISTS `students`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `students` (
  `student_id` int(11) NOT NULL AUTO_INCREMENT,
  `gr_no` varchar(20) NOT NULL,
  `first_name` varchar(50) NOT NULL,
  `middle_name` varchar(50) DEFAULT NULL,
  `last_name` varchar(50) NOT NULL,
  `gender` enum('Male','Female','Other') NOT NULL,
  `dob` date NOT NULL,
  `blood_group` enum('A+','A-','B+','B-','AB+','AB-','O+','O-') DEFAULT NULL,
  `address_line` text NOT NULL,
  `city` varchar(50) DEFAULT 'Bhiwandi',
  `state` varchar(50) DEFAULT 'Maharashtra',
  `pincode` varchar(10) DEFAULT NULL,
  `contact_no` varchar(15) NOT NULL,
  `emergency_contact_no` varchar(15) DEFAULT NULL,
  `guardian_email` varchar(100) DEFAULT NULL,
  `aadhaar_encrypted` varbinary(255) DEFAULT NULL,
  `photo_filename` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `father_aadhaar_encrypted` varbinary(255) DEFAULT NULL,
  `mother_aadhaar_encrypted` varbinary(255) DEFAULT NULL,
  PRIMARY KEY (`student_id`),
  UNIQUE KEY `gr_no` (`gr_no`),
  KEY `idx_gr_no` (`gr_no`),
  KEY `idx_student_name` (`last_name`,`first_name`)
) ENGINE=InnoDB AUTO_INCREMENT=126 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `students`
--

LOCK TABLES `students` WRITE;
/*!40000 ALTER TABLE `students` DISABLE KEYS */;
INSERT INTO `students` VALUES (1,'1001','Ayesha','Imran','Shaikh','Female','2014-08-25',NULL,'855, Hafiz Nagar, Diwan Shah','Bhiwandi','Maharashtra','421302','9876543210',NULL,NULL,_binary 'béU\Ê\˜£i˛\Ó\ñO\Z∞t\0^¥R2ŸîªÃæ#',NULL,'2026-10-01 16:50:59','2026-10-01 16:50:59',NULL,NULL),(3,'1002','Sana','Abdul Rahman','Khan','Female','2015-11-03',NULL,'Zohra Apt. , Narpoli','Bhiwandi','Maharashtra','421302','9753186420',NULL,NULL,_binary 'Õærüï>w5˙†OïC∏ì\nß(\ÿÏÜöTuôHî\Õs',NULL,'2026-10-01 16:53:51','2026-10-01 16:53:51',NULL,NULL),(4,'1003','Ibrahim','Yusuf','Shaikh','Male','2015-05-11',NULL,'Fizan Compound, Millat Nagar','Bhiwandi','Maharashtra','421302','9812345678',NULL,NULL,_binary '\›+zEøz;\‹GM®i\Ë≠w\’hπ\Ë\Ò¶\¬ct\„O˛â5',NULL,'2026-10-01 16:56:37','2026-10-01 16:56:37',NULL,NULL),(5,'IES-2026-001','Ayaan','Tariq','Shaikh','Male','2023-01-15','O+','Flat 101, Gulzar Manzil, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110001','9820110002','parent.ies001@example.com',_binary '\—h¸§\‰!;g\Zà∑Xá£Bé\\ˇ≠7\È\»\‹a¥','IES-GR-001.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(6,'IES-2026-002','Zoya','Nadeem','Khan','Female','2022-11-10','A+','House 14, Gaibi Nagar, Pipeline Road','Bhiwandi','Maharashtra','421302','9820110003','9820110004','parent.ies002@example.com',_binary 'ú.ä˛l\› \\D4\· )Fê\—\”>º&\˜1\'T]ªnøπ','IES-GR-002.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(7,'IES-2026-003','Arham','Rizwan','Ansari','Male','2022-09-05','B+','Room 5, Noor Manzil, Kaneri','Bhiwandi','Maharashtra','421302','9820110005','9820110006','parent.ies003@example.com',_binary '0Cp\›I∫\‰#y˙¯ñßf¢\’:•Ωor®@\n∞k\’4U','IES-GR-003.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(8,'IES-2026-004','Inaya','Farhan','Qureshi','Female','2023-02-20','AB+','Bldg 3, Madhavi Compound, Dhamankar Naka','Bhiwandi','Maharashtra','421302','9820110007','9820110008','parent.ies004@example.com',_binary '9\…míf\Íy9ƒ∫¿\‚ú!\˜,¡º d8¢Åw\ra	›ó\','IES-GR-004.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(9,'IES-2026-005','Zaid','Asif','Patel','Male','2022-12-18','O+','Flat 202, Al-Madina Apt, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110009','9820110010','parent.ies005@example.com',_binary 'èà\"wUÄí\Ì®∂Ω\Î\Ò\Îè\ÏÂâæÅÀπ\Û\Ô&¥\ŸÀ§êñ\◊','IES-GR-005.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(10,'IES-2026-006','Aayat','Imran','Sayyed','Female','2023-03-12','A-','House 42, Bengal Pura, Khadipar','Bhiwandi','Maharashtra','421302','9820110011','9820110012','parent.ies006@example.com',_binary 'íØ≥\\]J∑)ûn≠™HqgËô∂º&:∏J7\Ùµ','IES-GR-006.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(11,'IES-2026-007','Kabir','Rajesh','Sharma','Male','2022-10-25','B+','Flat 401, Sai Plaza, Kamatghar','Bhiwandi','Maharashtra','421302','9820110013','9820110014','parent.ies007@example.com',_binary '\≈F\Ú(ó\ık+à\”\È\ÿ6`\€\Ó\Ó§\Úy\Î™\Ò{Ä(\◊c\‚','IES-GR-007.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(12,'IES-2026-008','Anabia','Shahid','Momin','Female','2023-01-08','O-','Gala 12, Samad Seth Compound, Bhiwandi','Bhiwandi','Maharashtra','421302','9820110015','9820110016','parent.ies008@example.com',_binary '\ÿ}\‡õt\Á!=EΩö\»elK\0s>\„bgZN\Óò\Ÿ~ä','IES-GR-008.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(13,'IES-2026-009','Rehan','Waseem','Choudhary','Male','2022-08-14','O+','Room 8, Gulshan Colony, Nagaon','Bhiwandi','Maharashtra','421302','9820110017','9820110018','parent.ies009@example.com',_binary 'çè|}4ñoG§\'5^\¬BQ ¸˚\Â˝$÷°ùπ','IES-GR-009.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(14,'IES-2026-010','Aliza','Javed','Siddiqui','Female','2023-02-02','B+','Flat 303, Rehmat Palace, Patel Compound','Bhiwandi','Maharashtra','421302','9820110019','9820110020','parent.ies010@example.com',_binary '∏à§\r«ØÕ¢πE6\\\ÔV0\È\…˝\»f\ıHº\ÂiÇù\ÿ\”','IES-GR-010.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(15,'IES-2026-011','Hamza','Iqbal','Khan','Male','2021-12-14','A+','House 5, Gulzar Nagar, Khadipar','Bhiwandi','Maharashtra','421302','9820110021','9820110022','parent.ies011@example.com',_binary 'e\Ã6¥\'\◊\–1õññª˚˚°b\√(áQ/õ;\Ú\‚','IES-GR-011.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(16,'IES-2026-012','Myra','Sameer','Patil','Female','2022-02-18','B+','Flat 102, Siddhivinayak Apt, Narpoli','Bhiwandi','Maharashtra','421302','9820110023','9820110024','parent.ies012@example.com',_binary '\"¿™&•\“lÑ±Œ¨E\Îy H˙æRbªÑ/#ë	ºøø:','IES-GR-012.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(17,'IES-2026-013','Rayyan','Munir','Shaikh','Male','2021-10-09','O+','Room 19, Roshan Baug, Kaneri','Bhiwandi','Maharashtra','421302','9820110025','9820110026','parent.ies013@example.com',_binary 'po®\›¿\ƒ\≈x0LS\ﬂ\"\◊¡l\Ïm∫ª ≤\¬c,Z\ﬂ\Ë9','IES-GR-013.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(18,'IES-2026-014','Hafsa','Tanveer','Ansari','Female','2022-03-29','AB+','Flat 504, Al-Falah Tower, Nizampur','Bhiwandi','Maharashtra','421302','9820110027','9820110028','parent.ies014@example.com',_binary 'ü¿!c\›\Ôfg§\‚ˇiß\„\Êµ:Õ¶Vò\»ˇfº_ùø','IES-GR-014.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(19,'IES-2026-015','Ibrahim','Naeem','Sayyed','Male','2021-08-21','B-','House 22, Islampura, Mandai','Bhiwandi','Maharashtra','421302','9820110029','9820110030','parent.ies015@example.com',_binary '\–f+∑òSè®\ÃX\ÊbØ\‰ó{Cùª\r$M\…;	Ÿô','IES-GR-015.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(20,'IES-2026-016','Zara','Sajid','Qureshi','Female','2022-01-11','A+','Room 3, Qureshi Mohalla, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110031','9820110032','parent.ies016@example.com',_binary '\„VÅë!7 ∫[PÜàZ\ﬂ]¯\ı6~ö{Y\—\\\ÿ@','IES-GR-016.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(21,'IES-2026-017','Vivaan','Pradeep','Jadhav','Male','2021-11-04','O+','Bldg 2, Shivneri CHS, Anjurphata','Bhiwandi','Maharashtra','421302','9820110033','9820110034','parent.ies017@example.com',_binary 'H^\ﬂ/\Í\ˆ#∑ßW™båAóqi\Ÿ\–qù-r\Z~4','IES-GR-017.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(22,'IES-2026-018','Khadija','Salman','Momin','Female','2022-04-15','B+','Flat 201, Diamond Heights, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110035','9820110036','parent.ies018@example.com',_binary '\Ó\≈y®a‘£àz}dπ\œ¿\Ó>\Ô\n\n\'¥)W˙Ö','IES-GR-018.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(23,'IES-2026-019','Faizan','Khalil','Choudhary','Male','2021-09-30','O-','House 11, Azmi Nagar, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110037','9820110038','parent.ies019@example.com',_binary 'Å\◊%ôÄë™0n\ı¸Ñn,æ^¸\÷)¡_1\ﬁ–ß\Õ','IES-GR-019.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(24,'IES-2026-020','Ruhi','Adnan','Shaikh','Female','2022-05-19','A+','Room 14, Noor Baug, Dargah Road','Bhiwandi','Maharashtra','421302','9820110039','9820110040','parent.ies020@example.com',_binary '\0™;≠îû]x≥ÿ´&k _@±Ω°\“e∞ªÄ°≤\"E','IES-GR-020.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(25,'IES-2026-021','Aamir','Mansoor','Khan','Male','2020-03-14','O+','Bldg 5, Pearl Apt, Teen Batti','Bhiwandi','Maharashtra','421302','9820110041','9820110042','parent.ies021@example.com',_binary '∑\r}_\ˆyÑ˝\‹U;æ\”v+æO_^z¸&`;∫^1','IES-GR-021.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(26,'IES-2026-022','Zoya','Arif','Shaikh','Female','2020-11-22','A+','House 78, Samad Nagar, Kaneri','Bhiwandi','Maharashtra','421302','9820110043','9820110044','parent.ies022@example.com',_binary 'J]\ÁR*°û3ãûõ\r\nc\…≈äcs	•\ÂvEA3}o','IES-GR-022.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(27,'IES-2026-023','Mohammed','Shabbir','Ali','Male','2021-01-05','B+','Room 12, Raza Chawl, Gaibi Nagar','Bhiwandi','Maharashtra','421302','9820110045','9820110046','parent.ies023@example.com',_binary 'ëD\'¯¿j\0úø€ÜèTs\ÁNu?å»Æ\Ô\Í)^gt_\∆\¬','IES-GR-023.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(28,'IES-2026-024','Fatima','Ismail','Patel','Female','2020-08-19','AB+','Flat 301, Yasmeen Palace, Khadipar','Bhiwandi','Maharashtra','421302','9820110047','9820110048','parent.ies024@example.com',_binary 'å£\»Œ¢q\”¬íY1\r\û˛ò;*©5\∆n\0≤\‘a’É˛','IES-GR-024.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(29,'IES-2026-025','Rayan','Tariq','Ansari','Male','2021-05-12','O+','Room 4, Momin Galli, Mandai','Bhiwandi','Maharashtra','421302','9820110049','9820110050','parent.ies025@example.com',_binary 'Lw\n\Òﬂ∫D•\· ≥w\\œAûo\\\Ê\\\Ù	,\"zz¿ó¯','IES-GR-025.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(30,'IES-2026-026','Maryam','Rizwan','Sayyed','Female','2020-12-30','A-','House 50, Kotgate, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110051','9820110052','parent.ies026@example.com',_binary '\Îõ6\ƒ$T\Ô≠\0aB!˙:\ÓΩRäw\ı°≠ö\ÎÇx	Æ∑ê','IES-GR-026.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(31,'IES-2026-027','Ibrahim','Wasim','Qureshi','Male','2021-02-18','B+','Flat 104, Bismillah Heights, Nizampur','Bhiwandi','Maharashtra','421302','9820110053','9820110054','parent.ies027@example.com',_binary 'ãßñ&ˇ\˜}f\Ú,;\Íä›•%aX\\¢±\Ó§iK\‘x\Ì\≈\Ì','IES-GR-027.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(32,'IES-2026-028','Sara','Nadeem','Siddiqui','Female','2020-09-25','O+','House 16, Gulzar Manzil, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110055','9820110056','parent.ies028@example.com',_binary '8A6I≠∞Bx*8l\ÎK]¡ç|ΩØp\Í\‡1©','IES-GR-028.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(33,'IES-2026-029','Hamza','Nasir','Khan','Male','2021-04-08','AB-','Room 9, Bilal Compound, Nagaon','Bhiwandi','Maharashtra','421302','9820110057','9820110058','parent.ies029@example.com',_binary 'V\ÍÜ4\ﬂ\À*ù0§»°ÑO\–4\ˆ\…(g$\„fO1ûˇ\Z©','IES-GR-029.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(34,'IES-2026-030','Ananya','Rajesh','Sharma','Female','2020-10-15','A+','Flat 204, Omkar Tower, Kamatghar','Bhiwandi','Maharashtra','421302','9820110059','9820110060','parent.ies030@example.com',_binary '+\Z\0I\„≠¥\’\⁄Uˇ5¨•%)\ÔV\Êñ-\‘kTESôE$','IES-GR-030.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(35,'IES-2026-031','Bilal','Anwar','Shaikh','Male','2019-07-21','B+','House 9, Fatima Manzil, Khadipar','Bhiwandi','Maharashtra','421302','9820110061','9820110062','parent.ies031@example.com',_binary ':Ω;Uì†[èL(\Ó∑L;˘H\ı·áÖ\n\“E\√eê·çª','IES-GR-031.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(36,'IES-2026-032','Alina','Farooq','Ansari','Female','2020-02-14','O+','Flat 101, Mehboob Apt, Kaneri','Bhiwandi','Maharashtra','421302','9820110063','9820110064','parent.ies032@example.com',_binary '\"≠]_\‚$!ïJöôb*Z˙˛4æÓ•ßA\·$Ω#«ä','IES-GR-032.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(37,'IES-2026-033','Danish','Mustafa','Khan','Male','2019-11-03','A+','Room 17, Barkat Compound, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110065','9820110066','parent.ies033@example.com',_binary 'x≥ºÖ9(-\ıÜ\¬ƒÉ:êDÑö#÷ß¶ä\Ìkä\Ò\ÁÉ','IES-GR-033.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(38,'IES-2026-034','Aamna','Sikandar','Sayyed','Female','2020-04-18','AB+','House 31, Islampura, Nizampur','Bhiwandi','Maharashtra','421302','9820110067','9820110068','parent.ies034@example.com',_binary 'Xr<\ﬁj…ì\ıP\‘\·$~ôK%B^æ>M[≠•\0ˇg','IES-GR-034.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(39,'IES-2026-035','Sufiyan','Jalal','Momin','Male','2019-09-12','O-','Flat 402, Al-Raza Tower, Teen Batti','Bhiwandi','Maharashtra','421302','9820110069','9820110070','parent.ies035@example.com',_binary '’Öz¡x<\¬\ﬁ\Ú^ByÄ\«\’9qÄ1\„B¯áv','IES-GR-035.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(40,'IES-2026-036','Haniya','Kashif','Patel','Female','2020-01-29','B+','Room 11, Rehmat Chawl, Gaibi Nagar','Bhiwandi','Maharashtra','421302','9820110071','9820110072','parent.ies036@example.com',_binary 'Üs%¯\ÁSµ\ƒ\‰ü\‡î≈©h\0\Ùx/`£ÆpPæ\‚GKøÜà','IES-GR-036.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(41,'IES-2026-037','Aarav','Suresh','Gupta','Male','2019-12-08','A+','Flat 203, Ganesh Kripa, Dhamankar Naka','Bhiwandi','Maharashtra','421302','9820110073','9820110074','parent.ies037@example.com',_binary '\Ùû\—#•Ñ(Q¢\n≤÷∫\ﬂ\ñ\„W[}∑á˘Iá\◊\˜O','IES-GR-037.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(42,'IES-2026-038','Sana','Irfan','Qureshi','Female','2020-05-23','O+','House 8, Qureshi Mohalla, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110075','9820110076','parent.ies038@example.com',_binary '¨\ƒ¸=_c\–Cè,40OvV∑iùBR!Ç|\’\≈B','IES-GR-038.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(43,'IES-2026-039','Owais','Feroz','Choudhary','Male','2019-08-30','B-','Room 21, New Basti, Nagaon','Bhiwandi','Maharashtra','421302','9820110077','9820110078','parent.ies039@example.com',_binary 'æ\‚î\‚7\‹~:\Ë#\ÚB˙X]çU\‹$\¬\–\À>t;kÄB∞≥','IES-GR-039.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(44,'IES-2026-040','Zunaira','Rashid','Siddiqui','Female','2020-03-07','AB+','Flat 501, Diamond Palace, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110079','9820110080','parent.ies040@example.com',_binary '–ÜÇ¡\Ú\Ól\Ë`≠\⁄\»\‰\◊eä3V\ÍW[≠≠CÖW\Ï\nù','IES-GR-040.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(45,'IES-2026-041','Adnan','Shakeel','Ansari','Male','2018-06-15','O+','House 14, Noor Baug, Kaneri','Bhiwandi','Maharashtra','421302','9820110081','9820110082','parent.ies041@example.com',_binary '7\Ëqr\0\Â7A\ﬂ\Œ’¥f©:òT0\Ã\◊˚zX\œ+\∆|\◊ã\‘','IES-GR-041.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(46,'IES-2026-042','Bushra','Jameel','Khan','Female','2019-01-20','A+','Flat 202, Royal Apt, Khadipar','Bhiwandi','Maharashtra','421302','9820110083','9820110084','parent.ies042@example.com',_binary '¢_c˝\∆Ià∏\ÎQ/\Ã˙}\˜\∆Zì`£U˙Âë¥\›÷éÃâ¿','IES-GR-042.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(47,'IES-2026-043','Taha','Mukhtar','Shaikh','Male','2018-10-11','B+','Room 6, Gulshan Chawl, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110085','9820110086','parent.ies043@example.com',_binary 'Èµî‹îª∑pÄ\»<vbXbRë#Kû	A´æ8u jV','IES-GR-043.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(48,'IES-2026-044','Sadia','Ilyas','Patel','Female','2019-03-04','O-','Flat 303, Al-Hasan Tower, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110087','9820110088','parent.ies044@example.com',_binary 'ÖÇáÇÉî\∆\;$ã\Ú{ùL¶:B[ΩçÑñ-x8Œº\„P','IES-GR-044.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(49,'IES-2026-045','Umar','Ashfaq','Sayyed','Male','2018-08-28','AB+','House 45, Dargah Mohalla, Mandai','Bhiwandi','Maharashtra','421302','9820110089','9820110090','parent.ies045@example.com',_binary 'P7Ç\Õèa3ifë≥è£\÷n∫a\mÅ≥nÄ4b\”*','IES-GR-045.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(50,'IES-2026-046','Afrin','Wahid','Momin','Female','2019-02-17','A+','Room 19, Patel Compound, Gaibi Nagar','Bhiwandi','Maharashtra','421302','9820110091','9820110092','parent.ies046@example.com',_binary 'Fm/\Z\ÚG\–\\\„9]ïo†ú\ˆ¿<qm\r∏p#ã\‰','IES-GR-046.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(51,'IES-2026-047','Rohan','Santosh','Mishra','Male','2018-11-09','B+','Flat 101, Radha Krishna CHS, Narpoli','Bhiwandi','Maharashtra','421302','9820110093','9820110094','parent.ies047@example.com',_binary 'ä-ìõûD¡xMFL{Q\rÉ$t\√\0\n\√+B&W_Z®\ı','IES-GR-047.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(52,'IES-2026-048','Madiha','Altaf','Qureshi','Female','2019-04-12','O+','Room 10, Meat Market Galli, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110095','9820110096','parent.ies048@example.com',_binary '£\’[\‚•&^fˇ#ùi+\ÙéÜ\Î\Ì(:\‚.\Ô√är}\≈f','IES-GR-048.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(53,'IES-2026-049','Arman','Liaquat','Choudhary','Male','2018-07-23','AB-','House 27, Nagaon Pipeline Road','Bhiwandi','Maharashtra','421302','9820110097','9820110098','parent.ies049@example.com',_binary '/…∫Gz\≈*L\ı\ÊÉ8\ÙAY¿TUtÕô≠ﬂï\r&†µ','IES-GR-049.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(54,'IES-2026-050','Sumayya','Khurram','Siddiqui','Female','2019-05-30','B+','Flat 404, Rehmat Manzil, Nizampur','Bhiwandi','Maharashtra','421302','9820110099','9820110100','parent.ies050@example.com',_binary 'YŒ∫-Q\ÌÅL2S¢dñ˙3•tπ¨∂ˇÉ	\«Àìc”¢','IES-GR-050.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(55,'IES-2026-051','Sameer','Kamran','Khan','Male','2017-05-18','A+','Flat 103, Silver Apt, Teen Batti','Bhiwandi','Maharashtra','421302','9820110101','9820110102','parent.ies051@example.com',_binary '\l∫+Ø‹õ0fv±∑ã™cß»ëfs¡\Œ;ií_\ÓîMO*','IES-GR-051.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(56,'IES-2026-052','Tanzeela','Abrar','Shaikh','Female','2018-01-24','O+','House 56, Samad Seth Compound, Khadipar','Bhiwandi','Maharashtra','421302','9820110103','9820110104','parent.ies052@example.com',_binary 'x˛¿í≤uØ)$∏\Ê\nº‡™®J¥s©´\ÏÜ<cΩÕÄù^','IES-GR-052.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(57,'IES-2026-053','Nabeel','Shaukat','Ansari','Male','2017-09-02','B+','Room 15, Ansari Mohalla, Kaneri','Bhiwandi','Maharashtra','421302','9820110105','9820110106','parent.ies053@example.com',_binary '\Ìöπë\‰JD…∏=\Û\‹˘@æ+0!ò\«,\ZΩïJ\Ÿ_','IES-GR-053.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(58,'IES-2026-054','Humaira','Rehan','Patel','Female','2018-03-15','AB+','Flat 204, Yasmin Tower, Nizampur','Bhiwandi','Maharashtra','421302','9820110107','9820110108','parent.ies054@example.com',_binary 'sá›±çóTôMµÕ£hïR\ŒmΩDor\'êäoL2ÉN&P','IES-GR-054.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(59,'IES-2026-055','Farhan','Azhar','Sayyed','Male','2017-12-11','O-','House 12, Peerani Pada, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110109','9820110110','parent.ies055@example.com',_binary '\\J®§\’\Ò\Íí\«[≤\«\0U\r\≈\‹\Ã\˜\ŸLMÅú}ß\“LºE','IES-GR-055.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(60,'IES-2026-056','Iqra','Yusuf','Momin','Female','2018-04-20','A-','Room 7, Diamond Chawl, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110111','9820110112','parent.ies056@example.com',_binary '5bï\⁄˘a\·(ÅpÄ©∂∞¬ïµaÆhT\ÚîSsK?y\√\Ï','IES-GR-056.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(61,'IES-2026-057','Yash','Dinesh','Patil','Male','2017-10-05','B+','Flat 302, Trimurti Complex, Kamatghar','Bhiwandi','Maharashtra','421302','9820110113','9820110114','parent.ies057@example.com',_binary '¨\„¯\Ùòí–ç\∆x…∞\Ì\”JL®\œzyA∂\‚W1Pˇ','IES-GR-057.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(62,'IES-2026-058','Misbah','Sharif','Qureshi','Female','2018-02-11','O+','House 29, Kasai Wada, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110115','9820110116','parent.ies058@example.com',_binary 'ì>^æ´\\\Ú\Ò\√\…Võê(†õúD#˙`A\√\◊—ß≤™1∫','IES-GR-058.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(63,'IES-2026-059','Saad','Mansur','Choudhary','Male','2017-08-16','A+','Room 2, Green View, Gaibi Nagar','Bhiwandi','Maharashtra','421302','9820110117','9820110118','parent.ies059@example.com',_binary 'K\\1y\”\„\Á¥\Â\Í\€1µé!jAIB\‚»êÉG¨CÉ','IES-GR-059.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(64,'IES-2026-060','Laiba','Fayyaz','Siddiqui','Female','2018-06-01','B+','Flat 503, Al-Kausar Apt, Dhamankar Naka','Bhiwandi','Maharashtra','421302','9820110119','9820110120','parent.ies060@example.com',_binary '\ZFõ#[\»SΩC\’\–\ﬂ\ƒw\„Ä\ c\◊©ú]àÖ\◊>\ \…J','IES-GR-060.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(65,'IES-2026-061','Shahid','Zubair','Shaikh','Male','2016-04-10','O+','House 34, Ansar Nagar, Khadipar','Bhiwandi','Maharashtra','421302','9820110121','9820110122','parent.ies061@example.com',_binary '\«v;ò\⁄p|;õ¢\‘5P€ë3mπä\„˝‘ûéL\¬Ÿ≤ßΩ','IES-GR-061.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(66,'IES-2026-062','Ayesha','Rashid','Khan','Female','2017-01-19','A+','Flat 104, Mehbooba Heights, Nizampur','Bhiwandi','Maharashtra','421302','9820110123','9820110124','parent.ies062@example.com',_binary 'ΩÈµõ‹ádëñO˘¢K\‡9¶j!i˙\◊¥d¸àPŸå\ÂJ','IES-GR-062.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(67,'IES-2026-063','Zubair','Afzal','Ansari','Male','2016-09-27','B+','Room 18, Gulshan Colony, Kaneri','Bhiwandi','Maharashtra','421302','9820110125','9820110126','parent.ies063@example.com',_binary 'É\—ZybÉ\Ó;4FU%v\0•*˝˝<\÷\”W≈ÆC#ã˘\Ã','IES-GR-063.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(68,'IES-2026-064','Mantasha','Sohail','Patel','Female','2017-02-14','AB+','Flat 301, Madina Palace, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110127','9820110128','parent.ies064@example.com',_binary 'l@\ﬂ	o\÷M7B∂87	EãŸè¢:°æ\ËDç_Xñ˛','IES-GR-064.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(69,'IES-2026-065','Moiz','Nawaz','Sayyed','Male','2016-11-05','O-','House 90, Kotgate, Teen Batti','Bhiwandi','Maharashtra','421302','9820110129','9820110130','parent.ies065@example.com',_binary 'o\‹}%Ç\ŸØ±o£N\È\ÛÕâ,ëD>\Ò[ßÇèKmº\√','IES-GR-065.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(70,'IES-2026-066','Muskan','Intekhab','Momin','Female','2017-03-31','B+','Room 12, Bengal Chawl, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110131','9820110132','parent.ies066@example.com',_binary 'æ\rå\\\‘}¸ò+/&¿8_sPVë\n&çeŸª\˜\√;É','IES-GR-066.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(71,'IES-2026-067','Aditya','Mahesh','Shinde','Male','2016-07-22','A+','Flat 401, Shivam Complex, Kamatghar','Bhiwandi','Maharashtra','421302','9820110133','9820110134','parent.ies067@example.com',_binary 'üπk9™[z\¬rûô\Ëv\Ã:ãñZÆ≠¢*\Á˙ñ1¨í!©\∆','IES-GR-067.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(72,'IES-2026-068','Saba','Muzaffar','Qureshi','Female','2017-05-09','O+','House 16, Qureshi Baug, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110135','9820110136','parent.ies068@example.com',_binary '{\ıÿÑi{\—\‚¥Rñì\»√£µ´+w\‹?5àQz\Ô	≤Ω','IES-GR-068.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(73,'IES-2026-069','Aasif','Siraj','Choudhary','Male','2016-08-14','AB-','Room 5, Noor Manzil, Gaibi Nagar','Bhiwandi','Maharashtra','421302','9820110137','9820110138','parent.ies069@example.com',_binary '\ˆ+\€»¶:\‹8cD\‹.a±?Ç% ñLvÖ≤p|∫\Ó.\‚','IES-GR-069.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(74,'IES-2026-070','Uzma','Irfan','Siddiqui','Female','2017-04-18','A-','Flat 202, Crescent Tower, Nagaon','Bhiwandi','Maharashtra','421302','9820110139','9820110140','parent.ies070@example.com',_binary '*ä4q\rå{\Ë	\Bp{MéDî5QØD^\\É∫\Õ\˜¶','IES-GR-070.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(75,'IES-2026-071','Shoaib','Akram','Khan','Male','2015-06-25','B+','House 41, Islampura, Mandai','Bhiwandi','Maharashtra','421302','9820110141','9820110142','parent.ies071@example.com',_binary '\Ûˇ£\ÁS\‡\Ò\Âs5ITÆÅ˘É/õÆ\Ûë:¯(a5Äú?^','IES-GR-071.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(76,'IES-2026-072','Sana','Junaid','Shaikh','Female','2016-02-12','O+','Flat 102, Al-Badar Apt, Khadipar','Bhiwandi','Maharashtra','421302','9820110143','9820110144','parent.ies072@example.com',_binary '_ÆTvH\‰\ÌEìé\‰\“Æ|6\‹®L\Úr)\Í/∆úÆ','IES-GR-072.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(77,'IES-2026-073','Aman','Shahabuddin','Ansari','Male','2015-10-19','A+','Room 22, Patel Chawl, Kaneri','Bhiwandi','Maharashtra','421302','9820110145','9820110146','parent.ies073@example.com',_binary 'wo¡Ü\ÛYy\Ôè-\ﬁrQs;∏1{gŸ°ºRF1&à\Ó\\\›','IES-GR-073.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(78,'IES-2026-074','Shifa','Qadeer','Patel','Female','2016-03-22','AB+','Flat 501, Rahmat Villa, Nizampur','Bhiwandi','Maharashtra','421302','9820110147','9820110148','parent.ies074@example.com',_binary 'k\Ô;G3.óKåW	∑\«$]2íyKF+XW\Áh¸ä\ı\¬','IES-GR-074.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(79,'IES-2026-075','Danish','Imtiaz','Sayyed','Male','2015-08-30','O-','House 83, Gulshan Baug, Teen Batti','Bhiwandi','Maharashtra','421302','9820110149','9820110150','parent.ies075@example.com',_binary '\ CºLêúØ\ÿ73Øöëo\ﬂ\‹\∆\⁄5‘é\r\Û|L]\⁄','IES-GR-075.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(80,'IES-2026-076','Nida','Mushtaq','Momin','Female','2016-05-14','B+','Room 14, Noor Seth Compound, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110151','9820110152','parent.ies076@example.com',_binary '¥:¢tö3\Û\ﬁ\Û≤h“îñe\ı¨t¡\‚tèß\Ô\'\„ã`','IES-GR-076.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(81,'IES-2026-077','Omkar','Vinod','More','Male','2015-12-03','A+','Flat 203, Siddhi CHS, Narpoli','Bhiwandi','Maharashtra','421302','9820110153','9820110154','parent.ies077@example.com',_binary '\ﬁ0qDo«ú\–∞úÁõ¶\Û\€ˇeãº\Íœîù\Îew]`','IES-GR-077.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(82,'IES-2026-078','Arshiya','Karamat','Qureshi','Female','2016-01-08','O+','Room 4, Kasai Wada, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110155','9820110156','parent.ies078@example.com',_binary '\÷,uh´™u	ä{}œΩ≤c›∫ç-öVB˛#b>âXêw','IES-GR-078.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(83,'IES-2026-079','Tawqeer','Habib','Choudhary','Male','2015-09-17','B-','House 5, Nagaon Pipe Compound','Bhiwandi','Maharashtra','421302','9820110157','9820110158','parent.ies079@example.com',_binary 's∫\ÿZl\ﬂ\◊x:¥£ñBZØJÜI\Ë6\Ïòcîÿ´º\Ãy','IES-GR-079.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(84,'IES-2026-080','Farheen','Aslam','Siddiqui','Female','2016-06-21','A+','Flat 304, Royal Castle, Dhamankar Naka','Bhiwandi','Maharashtra','421302','9820110159','9820110160','parent.ies080@example.com',_binary 'ì*kâ?≠?∑©ßÀï¨\Òû¬ôPÉ^úˇªbˇ\Â∑n;I=','IES-GR-080.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(85,'IES-2026-081','Arbaaz','Munaf','Shaikh','Male','2014-04-18','O+','House 19, Gaibi Nagar Pipeline Road','Bhiwandi','Maharashtra','421302','9820110161','9820110162','parent.ies081@example.com',_binary '˘√°„¢üñ<ﬁ¨Å~\Ó\Ÿa~‘ÆÇƒ≤¢\Œ2','IES-GR-081.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(86,'IES-2026-082','Nazneen','Rashid','Khan','Female','2015-01-11','A+','Flat 101, Diamond Palace, Teen Batti','Bhiwandi','Maharashtra','421302','9820110163','9820110164','parent.ies082@example.com',_binary '%œ°Xe¥¡H-x\‹R@\ÿx<\“HÃººΩU\Î\‘\Ó®\"£W','IES-GR-082.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(87,'IES-2026-083','Kaif','Anis','Ansari','Male','2014-08-09','B+','Room 11, Momin Mohalla, Kaneri','Bhiwandi','Maharashtra','421302','9820110165','9820110166','parent.ies083@example.com',_binary '√∞HÉ∂\–W\Îê]p®N,é\Í«à 2V®Äx\‘5ó\Ã','IES-GR-083.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(88,'IES-2026-084','Tasneem','Habibullah','Patel','Female','2015-02-28','AB+','Flat 403, Golden Tower, Nizampur','Bhiwandi','Maharashtra','421302','9820110167','9820110168','parent.ies084@example.com',_binary '\Õx£∫ˇYë]L#\Ô\œ\’˚›∏Bn\Ïî–ª-\˜J¨J\ıP','IES-GR-084.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(89,'IES-2026-085','Wasim','Akhtar','Sayyed','Male','2014-11-14','O-','House 7, Islampura, Khadipar','Bhiwandi','Maharashtra','421302','9820110169','9820110170','parent.ies085@example.com',_binary '≤˘Lx¿l£Ø\”)u\˜J*Ω†\Ã\⁄\Ùëé¿t]⁄Ä`Vj','IES-GR-085.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(90,'IES-2026-086','Zeenat','Nizamuddin','Momin','Female','2015-03-17','B+','Room 23, Madina Chawl, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110171','9820110172','parent.ies086@example.com',_binary '¿®ê\Ù<Uu\Ô\÷˙,V^Næx\“r\˜F-/]1£K\Ï˝M','IES-GR-086.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(91,'IES-2026-087','Pranav','Sanjay','Bhoir','Male','2014-07-26','A+','Flat 301, Sai Kripa CHS, Anjurphata','Bhiwandi','Maharashtra','421302','9820110173','9820110174','parent.ies087@example.com',_binary '7éÿ®hØùtoH\«\ÌVñ≠N\¬\—4\ \“X','IES-GR-087.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(92,'IES-2026-088','Alfiya','Sultan','Qureshi','Female','2015-04-05','O+','House 14, Kasai Mohalla, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110175','9820110176','parent.ies088@example.com',_binary 'fV|tP≤!c=\"πQ\€2\ﬂ\”Cê∫áAÅ{\√¡m¢','IES-GR-088.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(93,'IES-2026-089','Shadab','Rafiq','Choudhary','Male','2014-10-30','B-','Room 8, Green Park Chawl, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110177','9820110178','parent.ies089@example.com',_binary '∑\˜\0\Ê\⁄>\Óˇ\ÚG&…¥{pNb£}Ω\‘xoI*å,','IES-GR-089.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(94,'IES-2026-090','Rukhsar','Kashif','Siddiqui','Female','2015-05-19','AB+','Flat 204, Rehmat Heights, Dhamankar Naka','Bhiwandi','Maharashtra','421302','9820110179','9820110180','parent.ies090@example.com',_binary 'ù$B\¬\‘FTøjˇ˝\„|OåQN¨\„\Â\œTWai	O¯òU','IES-GR-090.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(95,'IES-2026-091','Altamash','Bashir','Khan','Male','2013-05-20','A+','Flat 302, Noor Heights, Khadipar','Bhiwandi','Maharashtra','421302','9820110181','9820110182','parent.ies091@example.com',_binary 'f‡Æ™McB\Î\Ïe]™§7\Ã2\ËÈãñ√ó\Ûiuòöh˘','IES-GR-091.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(96,'IES-2026-092','Sumbul','Ghalib','Shaikh','Female','2014-01-16','B+','House 55, Bengal Pura, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110183','9820110184','parent.ies092@example.com',_binary '\Í\‘b‘ÜÖä\Ÿ˛\—GpêiF.Vøu\∆\…Îüí\ˆ†u^','IES-GR-092.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(97,'IES-2026-093','Mudassir','Taufiq','Ansari','Male','2013-09-12','O+','Room 17, Barkat Chawl, Kaneri','Bhiwandi','Maharashtra','421302','9820110185','9820110186','parent.ies093@example.com',_binary 'úÉ\"\"Ñ\Û±Ä\√zø_\Íy\—~ïî∂L\÷\ˆr£Rº˘g\ƒ','IES-GR-093.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(98,'IES-2026-094','Gulafshan','Mumtaz','Patel','Female','2014-03-25','AB+','Flat 103, Al-Haram Apt, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110187','9820110188','parent.ies094@example.com',_binary 'Sã;[\”|ï\Î¶\Ï\Îñ\ƒI¢•19å∞\‚b’úÏïëå-','IES-GR-094.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(99,'IES-2026-095','Zeeshan','Kamal','Sayyed','Male','2013-12-08','A-','House 8, Dargah Road, Mandai','Bhiwandi','Maharashtra','421302','9820110189','9820110190','parent.ies095@example.com',_binary '|J\Õ˝Éd<@Y4eqK¥¬É§ﬂ≤}˛Qç~\ÎÜ5\‹2','IES-GR-095.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(100,'IES-2026-096','Shaista','Parvez','Momin','Female','2014-04-14','O+','Room 30, Samad Compound, Nizampur','Bhiwandi','Maharashtra','421302','9820110191','9820110192','parent.ies096@example.com',_binary '\Ò[>H¢1ö\«\ÚO<˛@\Ë¨dhûN\–>\Áñ%\⁄3î-','IES-GR-096.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(101,'IES-2026-097','Sahil','Mangesh','Thakur','Male','2013-08-03','B+','Flat 401, Shree Ram Arcade, Kamatghar','Bhiwandi','Maharashtra','421302','9820110193','9820110194','parent.ies097@example.com',_binary '\√n\Ì≤@Ucú©;\Œ\"\◊\02á\∆C|ÃÉömÑ\‹u¶Á™îâ','IES-GR-097.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(102,'IES-2026-098','Mehwish','Naushad','Qureshi','Female','2014-02-19','A+','House 12, Meat Market Galli, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110195','9820110196','parent.ies098@example.com',_binary '°\ç’íZêóÄCîÅqáâ]\„\È\Ù\‚(avX\Ã\·','IES-GR-098.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(103,'IES-2026-099','Noman','Sirajuddin','Choudhary','Male','2013-11-27','O-','Room 9, Bilal Chawl, Nagaon','Bhiwandi','Maharashtra','421302','9820110197','9820110198','parent.ies099@example.com',_binary '\Zæ†!o©£s\€[\Ë\‰v∂Å=\–\’E3õ∏Q\Í°98_','IES-GR-099.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(104,'IES-2026-100','Heena','Mahmood','Siddiqui','Female','2014-06-10','B+','Flat 502, Bismillah Tower, Teen Batti','Bhiwandi','Maharashtra','421302','9820110199','9820110200','parent.ies100@example.com',_binary '7pñ∂4ã|ê2ÿã¡\»\nLôh\—gÆ}s÷¢†°P\Œ','IES-GR-100.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(105,'IES-2026-101','Danish','Feroz','Shaikh','Male','2012-04-12','O+','House 28, Azmi Nagar, Shanti Nagar','Bhiwandi','Maharashtra','421302','9820110201','9820110202','parent.ies101@example.com',_binary ',}°˚<¸ïETR\Ô6\⁄\—¯\–/¥\ eÉTRﬁΩ9|\“','IES-GR-101.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(106,'IES-2026-102','Aiman','Shakeer','Khan','Female','2013-01-05','A+','Flat 201, Diamond Heights, Teen Batti','Bhiwandi','Maharashtra','421302','9820110203','9820110204','parent.ies102@example.com',_binary '\√Vã•Ø©\⁄L\—\›O\ﬂ\≈mJå\”\Ú—öLe≤≠â\÷\›\À\‡\◊`','IES-GR-102.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(107,'IES-2026-103','Arsalan','Naveed','Ansari','Male','2012-08-22','B+','Room 14, Momin Galli, Kaneri','Bhiwandi','Maharashtra','421302','9820110205','9820110206','parent.ies103@example.com',_binary '•I\Û yˇ˚†7@^I§?ö\Ï\˜{≠Bäø:\Ÿ¸\–g|ú','IES-GR-103.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(108,'IES-2026-104','Sania','Majid','Patel','Female','2013-03-18','AB+','Flat 304, Rehmat Villa, Khadipar','Bhiwandi','Maharashtra','421302','9820110207','9820110208','parent.ies104@example.com',_binary 'Jøë%\Û-v™˝+\Zé\ÍMJª\Ã\ p∂\‡E%\≈\Ê\Œ\\±∏F','IES-GR-104.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(109,'IES-2026-105','Faheem','Tanweer','Sayyed','Male','2012-10-31','O-','House 61, Kotgate, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110209','9820110210','parent.ies105@example.com',_binary '\›\ƒ±Ω	\·\ÔãL´\ÿ*¯ZBoãÄ´\ÏM\ @\'√í','IES-GR-105.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(110,'IES-2026-106','Simran','Akhtar','Momin','Female','2013-05-14','B+','Room 8, Samad Seth Chawl, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110211','9820110212','parent.ies106@example.com',_binary 'öBëëån`=@QB]«ê\»páwy\Ô±7\Ó\È8','IES-GR-106.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(111,'IES-2026-107','Kunal','Ashok','Gaikwad','Male','2012-06-19','A+','Flat 102, Gokul Dham, Narpoli','Bhiwandi','Maharashtra','421302','9820110213','9820110214','parent.ies107@example.com',_binary 'zñ6ãT&Æ¡∫)–Ñ†aéj¨Oπ Y\÷&\Ú\Òb\ x&','IES-GR-107.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(112,'IES-2026-108','Alishba','Noor','Qureshi','Female','2013-02-27','O+','House 19, Kasai Wada, Mandai','Bhiwandi','Maharashtra','421302','9820110215','9820110216','parent.ies108@example.com',_binary '∏\∆z≥º¨f\Ëû^˚\ıKn\Út!6\≈D˚∞3|XíI\˜','IES-GR-108.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(113,'IES-2026-109','Salman','Jaleel','Choudhary','Male','2012-11-15','B-','Room 21, New Basti, Nagaon','Bhiwandi','Maharashtra','421302','9820110217','9820110218','parent.ies109@example.com',_binary 'É\⁄~˚K†\ÀYø≈™4µ\ﬂ\Ùºë!Lv|¢éëb.éêA\Èa','IES-GR-109.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(114,'IES-2026-110','Shagufta','Imran','Siddiqui','Female','2013-04-09','AB-','Flat 403, Al-Kausar Tower, Nizampur','Bhiwandi','Maharashtra','421302','9820110219','9820110220','parent.ies110@example.com',_binary '\‰3Ås†\·ì+vµ+±ˇî 1£Ö§\Ó\“7®[4\Ú','IES-GR-110.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(115,'IES-2026-111','Tariq','Jamil','Khan','Male','2011-03-24','A+','House 31, Shanti Nagar Pipeline Road','Bhiwandi','Maharashtra','421302','9820110221','9820110222','parent.ies111@example.com',_binary '\Ï\Óˇµ\‹\Í¡\«{ª0yH\‰\‹C\Ÿ\Ì≠\ﬁ\Ë¨;\ 1','IES-GR-111.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(116,'IES-2026-112','Afreen','Babar','Shaikh','Female','2012-01-18','B+','Flat 501, Al-Falah Complex, Khadipar','Bhiwandi','Maharashtra','421302','9820110223','9820110224','parent.ies112@example.com',_binary '\0øz8UdiWáC\»b\"\”\Âo\Á.Ω¥≤D\÷\≈M\»G\–','IES-GR-112.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(117,'IES-2026-113','Sameer','Rashid','Ansari','Male','2011-09-07','O+','Room 10, Noor Baug Chawl, Kaneri','Bhiwandi','Maharashtra','421302','9820110225','9820110226','parent.ies113@example.com',_binary 'B:7\Z\n5L∞!\ÕÕÉP\⁄rπ#\"\g|5ôå	\"*\\\ﬂv','IES-GR-113.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(118,'IES-2026-114','Zainab','Shoaib','Patel','Female','2012-02-14','AB+','Flat 202, Crescent Palace, Millat Nagar','Bhiwandi','Maharashtra','421302','9820110227','9820110228','parent.ies114@example.com',_binary '\ÏÖ\«Gv\ˆ?âõ∏Õã\Â/\˜Én\ŸµFî\Ò\ˆ`Qù\—','IES-GR-114.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(119,'IES-2026-115','Irfan','Habib','Sayyed','Male','2011-12-29','O-','House 4, Dargah Mohalla, Mandai','Bhiwandi','Maharashtra','421302','9820110229','9820110230','parent.ies115@example.com',_binary 'Å\ÓE≤\ËH;£tÉ}\ﬁ,v\Ì\ D´L\Ù°9ø\ÚÑ´À¥ëq','IES-GR-115.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(120,'IES-2026-116','Shabnam','Mukhtar','Momin','Female','2012-04-22','A+','Room 25, Patel Compound, Nizampur','Bhiwandi','Maharashtra','421302','9820110231','9820110232','parent.ies116@example.com',_binary 'I&]õ\Ó§;≠Ã∞ï.p—á\[ùùî]\r8¨ñûÄ¶@','IES-GR-116.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(121,'IES-2026-117','Deepak','Ganesh','Pawar','Male','2011-07-15','B+','Flat 303, Sai Shraddha Apt, Dhamankar Naka','Bhiwandi','Maharashtra','421302','9820110233','9820110234','parent.ies117@example.com',_binary 'f,\‘?vf4ûîµ2\‹gi.õΩóøìî\Z™!\‹\”','IES-GR-117.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(122,'IES-2026-118','Nahid','Kalam','Qureshi','Female','2012-03-30','O+','House 11, Kasai Galli, Bazar Peth','Bhiwandi','Maharashtra','421302','9820110235','9820110236','parent.ies118@example.com',_binary 'P¿}X\√-V◊Ø∫c!(∑U\Á\ﬁˇb]∑lAá˛S<ãB\','IES-GR-118.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(123,'IES-2026-119','Nawaz','Giasuddin','Choudhary','Male','2011-10-18','B-','Room 6, Gulshan Basti, Nagaon','Bhiwandi','Maharashtra','421302','9820110237','9820110238','parent.ies119@example.com',_binary '˛p\€a>\˜[@uP\ÛLÜ˚\Ô˚∑\‘PoÆÅ\Û°°~∑#ú\0','IES-GR-119.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL),(124,'IES-2026-120','Rida','Tanveer','Siddiqui','Female','2012-05-11','AB+','Flat 404, Royal Castle, Teen Batti','Bhiwandi','Maharashtra','421302','9820110239','9820110240','parent.ies120@example.com',_binary '\Ú\“Ã∂P¿5\nsñ\—,ø™‹ÆéæúT®\‚p\Ô\ÎSŒÆ','IES-GR-120.jpg','2026-10-08 07:58:32','2026-10-08 07:58:32',NULL,NULL);
/*!40000 ALTER TABLE `students` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subjects`
--

DROP TABLE IF EXISTS `subjects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subjects` (
  `subject_id` int(11) NOT NULL AUTO_INCREMENT,
  `subject_code` varchar(20) NOT NULL,
  `subject_name` varchar(50) NOT NULL,
  `std` enum('Jr. KG','Sr. KG','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th') NOT NULL,
  `max_marks` int(11) NOT NULL DEFAULT 100,
  `passing_marks` int(11) NOT NULL DEFAULT 35,
  PRIMARY KEY (`subject_id`),
  UNIQUE KEY `uq_subject_code_std` (`subject_code`,`std`)
) ENGINE=InnoDB AUTO_INCREMENT=109 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subjects`
--

LOCK TABLES `subjects` WRITE;
/*!40000 ALTER TABLE `subjects` DISABLE KEYS */;
INSERT INTO `subjects` VALUES (1,'','English','5th',100,35),(13,'ENG-1','English','1st',100,35),(14,'HIN-1','Hindi','1st',100,35),(15,'MAR-1','Marathi','1st',100,35),(16,'MTH-1','Mathematics','1st',100,35),(17,'EVS1-1','EVS I','1st',100,35),(18,'EVS2-1','EVS II','1st',100,35),(19,'ENG-5','English','5th',100,35),(20,'HIN-5','Hindi','5th',100,35),(21,'MAR-5','Marathi','5th',100,35),(22,'MTH-5','Mathematics','5th',100,35),(23,'SCI-5','Science','5th',100,35),(24,'SST-5','Social Science','5th',100,35),(25,'ENG-JKG','English Rhymes & Oral','Jr. KG',50,18),(26,'MATH-JKG','Number Work','Jr. KG',50,18),(27,'ART-JKG','Colouring & Drawing','Jr. KG',50,18),(28,'EVS-JKG','General Awareness','Jr. KG',50,18),(29,'ENG-SKG','English Phonics & Writing','Sr. KG',50,18),(30,'MATH-SKG','Basic Arithmetic','Sr. KG',50,18),(31,'ART-SKG','Craft & Drawing','Sr. KG',50,18),(32,'EVS-SKG','Environmental Science','Sr. KG',50,18),(34,'URD-1','Urdu','1st',100,35),(38,'EVS-1','General Science / EVS','1st',100,35),(39,'SOC-1','Social Studies','1st',100,35),(40,'ENG-2','English','2nd',100,35),(41,'URD-2','Urdu','2nd',100,35),(42,'MAR-2','Marathi','2nd',100,35),(43,'HIN-2','Hindi','2nd',100,35),(44,'MTH-2','Mathematics','2nd',100,35),(45,'EVS-2','General Science / EVS','2nd',100,35),(46,'SOC-2','Social Studies','2nd',100,35),(47,'ENG-3','English','3rd',100,35),(48,'URD-3','Urdu','3rd',100,35),(49,'MAR-3','Marathi','3rd',100,35),(50,'HIN-3','Hindi','3rd',100,35),(51,'MTH-3','Mathematics','3rd',100,35),(52,'EVS-3','General Science / EVS','3rd',100,35),(53,'SOC-3','Social Studies','3rd',100,35),(54,'ENG-4','English','4th',100,35),(55,'URD-4','Urdu','4th',100,35),(56,'MAR-4','Marathi','4th',100,35),(57,'HIN-4','Hindi','4th',100,35),(58,'MTH-4','Mathematics','4th',100,35),(59,'EVS-4','General Science / EVS','4th',100,35),(60,'SOC-4','Social Studies','4th',100,35),(62,'URD-5','Urdu','5th',100,35),(66,'EVS-5','General Science / EVS','5th',100,35),(67,'SOC-5','Social Studies','5th',100,35),(68,'ENG-6','English','6th',100,35),(69,'URD-6','Urdu','6th',100,35),(70,'MAR-6','Marathi','6th',100,35),(71,'HIN-6','Hindi','6th',100,35),(72,'MTH-6','Mathematics','6th',100,35),(73,'EVS-6','General Science / EVS','6th',100,35),(74,'SOC-6','Social Studies','6th',100,35),(75,'ENG-7','English','7th',100,35),(76,'URD-7','Urdu','7th',100,35),(77,'MAR-7','Marathi','7th',100,35),(78,'HIN-7','Hindi','7th',100,35),(79,'MTH-7','Mathematics','7th',100,35),(80,'EVS-7','General Science / EVS','7th',100,35),(81,'SOC-7','Social Studies','7th',100,35),(82,'ENG-8','English','8th',100,35),(83,'URD-8','Urdu','8th',100,35),(84,'MAR-8','Marathi','8th',100,35),(85,'HIN-8','Hindi','8th',100,35),(86,'MTH-8','Mathematics','8th',100,35),(87,'EVS-8','General Science / EVS','8th',100,35),(88,'SOC-8','Social Studies','8th',100,35),(89,'ENG-9','English Higher','9th',100,35),(90,'URD-9','Urdu','9th',100,35),(91,'MAR-9','Marathi','9th',100,35),(92,'HIN-9','Hindi','9th',100,35),(93,'MTH-1-9','Mathematics (Algebra)','9th',100,35),(94,'MTH-2-9','Mathematics (Geometry)','9th',100,35),(95,'SCI-1-9','Science & Tech Part 1','9th',100,35),(96,'SCI-2-9','Science & Tech Part 2','9th',100,35),(97,'HIST-9','History & Civics','9th',100,35),(98,'GEOG-9','Geography','9th',100,35),(99,'ENG-10','English Higher','10th',100,35),(100,'URD-10','Urdu','10th',100,35),(101,'MAR-10','Marathi','10th',100,35),(102,'HIN-10','Hindi','10th',100,35),(103,'MTH-1-10','Mathematics (Algebra)','10th',100,35),(104,'MTH-2-10','Mathematics (Geometry)','10th',100,35),(105,'SCI-1-10','Science & Tech Part 1','10th',100,35),(106,'SCI-2-10','Science & Tech Part 2','10th',100,35),(107,'HIST-10','History & Civics','10th',100,35),(108,'GEOG-10','Geography','10th',100,35);
/*!40000 ALTER TABLE `subjects` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-10-26 16:56:48
