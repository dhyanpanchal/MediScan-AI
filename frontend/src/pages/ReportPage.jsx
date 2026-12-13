import React, { useState, useRef, useEffect } from 'react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import MedicalDisclaimer from '../components/MedicalDisclaimer';
import { 
  FileText, Upload, RefreshCw, ShieldAlert,
  Table, Eye, Loader2, CheckCircle2, AlertOctagon, Info,
  Activity, User, Clock, FileSpreadsheet, Building, Sparkles, AlertTriangle, Globe
} from 'lucide-react';

const UI_STRINGS = {
  English: {
    overview: "Overview", labResults: "Lab Results", clinicalNotes: "Clinical Notes",
    detectedReportType: "Detected Report Type", patientDetails: "Patient Details",
    executiveSummary: "Executive Summary", medicalHistory: "Medical History",
    presentingSymptoms: "Presenting Symptoms", labBiomarkers: "Laboratory Biomarkers",
    testColumn: "Biomarker", valueColumn: "Value", refRangeColumn: "Ref Range",
    statusColumn: "Status", keyFindings: "Key Findings", doctorNotes: "Clinical Notes",
    criticalAlerts: "Critical Alerts", noAlerts: "No critical alerts detected.",
    recommendations: "Clinical Recommendations", summaryHeader: "Quick Summary",
    healthStatus: "Health Status", riskLevel: "Risk Level",
    name: "Name", ageGender: "Age/Gender", date: "Date", physician: "Physician",
    aiInsight: "AI Insight", refLabel: "Ref", none: "None", notAvailable: "Not Available"
  },
  Hindi: {
    overview: "अवलोकन", labResults: "लैब परिणाम", clinicalNotes: "क्लिनिकल नोट्स",
    detectedReportType: "पहचाना गया रिपोर्ट प्रकार", patientDetails: "मरीज का विवरण",
    executiveSummary: "मुख्य सारांश", medicalHistory: "चिकित्सा इतिहास",
    presentingSymptoms: "वर्तमान लक्षण", labBiomarkers: "प्रयोगशाला बायोमार्कर",
    testColumn: "बायोमार्कर", valueColumn: "मान", refRangeColumn: "संदर्भ सीमा",
    statusColumn: "स्थिति", keyFindings: "प्रमुख निष्कर्ष", doctorNotes: "क्लिनिकल नोट्स",
    criticalAlerts: "महत्वपूर्ण अलर्ट", noAlerts: "कोई महत्वपूर्ण अलर्ट नहीं पाया गया।",
    recommendations: "क्लिनिकल सिफारिशें", summaryHeader: "त्वरित सारांश",
    healthStatus: "स्वास्थ्य स्थिति", riskLevel: "जोखिम स्तर",
    name: "नाम", ageGender: "उम्र/लिंग", date: "दिनांक", physician: "चिकित्सक",
    aiInsight: "एआई अंतर्दृष्टि", refLabel: "संदर्भ", none: "लागू नहीं", notAvailable: "उपलब्ध नहीं"
  },
  Gujarati: {
    overview: "વિહંગાવલોકન", labResults: "લેબ પરિણામો", clinicalNotes: "ક્લિનિકલ નોટ્સ",
    detectedReportType: "ઓળખાયેલ રિપોર્ટ પ્રકાર", patientDetails: "દર્દીની વિગતો",
    executiveSummary: "મુખ્ય સારાંશ", medicalHistory: "તબીબી ઇતિહાસ",
    presentingSymptoms: "હાલના લક્ષણો", labBiomarkers: "લેબોરેટરી બાયોમાર્કર્સ",
    testColumn: "બાયોમાર્કર", valueColumn: "મૂલ્ય", refRangeColumn: "સંદર્ભ સીમા",
    statusColumn: "સ્થિતિ", keyFindings: "મુખ્ય તારણો", doctorNotes: "ક્લિનિકલ નોટ્સ",
    criticalAlerts: "મહત્વપૂર્ણ ચેતવણીઓ", noAlerts: "કોઈ મહત્વપૂર્ણ ચેતવણીઓ મળી નથી.",
    recommendations: "ક્લિનિકલ ભલામણો", summaryHeader: "ઝડપી સારાંશ",
    healthStatus: "સ્વાસ્થ્ય સ્થિતિ", riskLevel: "જોખમનું સ્તર",
    name: "નામ", ageGender: "ઉંમર/જાતિ", date: "તારીખ", physician: "તબીબ/ડૉક્ટર",
    aiInsight: "AI ઇનસાઇટ", refLabel: "સંદર્ભ", none: "લાગુ નથી", notAvailable: "ઉપલબ્ધ નથી"
  }
};

const CLINICAL_TRANSLATIONS = {
  Hindi: {
    // Health status & risk
    'fair': 'ठीक-ठाक',
    'good': 'अच्छा',
    'needs attention': 'ध्यान देने की आवश्यकता है',
    'normal': 'सामान्य',
    'critical': 'गंभीर',
    'emergency': 'आपातकाल',
    'low': 'निम्न',
    'medium': 'मध्यम',
    'high': 'उच्च',

    // Test values & statuses
    'moderate': 'मध्यम',
    'mild': 'हल्का',
    'severe': 'गंभीर',
    'none': 'लागू नहीं',
    'not available': 'उपलब्ध नहीं',
    'n/a': 'लागू नहीं',
    'elevated': 'बढ़ा हुआ',
    'decreased': 'घटा हुआ',

    // Test Names
    'plaque and tartar buildup': 'दांतों पर मैल और प्लाक का जमना',
    'hemoglobin': 'हीमोग्लोबिन',
    'cholesterol': 'कोलेस्ट्रॉल',
    'd-dimer': 'डी-डाइमर (D-dimer)',
    'blood pressure': 'रक्तचाप (Blood Pressure)',
    'heart rate': 'हृदय गति (Heart Rate)',
    'cbc': 'सीबीसी (रक्त परीक्षण)',
    'electrolyte panel': 'इलेक्ट्रोलाइट पैनल',

    // Sentences & Summaries
    'no immediate emergency findings detected based only on this report.': 'इस रिपोर्ट के आधार पर कोई तत्काल आपातकालीन या गंभीर स्थिति नहीं पाई गई।',
    'no immediate emergency findings detected': 'कोई तत्काल आपातकालीन स्थिति नहीं पाई गई',
    'no critical alerts detected.': 'कोई महत्वपूर्ण अलर्ट नहीं पाया गया।',
    'no critical alerts detected': 'कोई महत्वपूर्ण अलर्ट नहीं पाया गया',
    'your dental report shows moderate plaque buildup and minor irritation. overall health is fair.': 'आपकी डेंटल रिपोर्ट में दांतों पर मध्यम मैल (प्लाक) और हल्की जलन दिखाई देती है। आपका समग्र दंत स्वास्थ्य ठीक-ठाक है।',
    'most of your report is stable. however, your hemoglobin is low and cholesterol is high. following a balanced diet and consulting a doctor can help.': 'आपकी अधिकांश रिपोर्ट स्थिर है। हालांकि, आपका हीमोग्लोबिन कम है और कोलेस्ट्रॉल अधिक है। संतुलित आहार लेना और डॉक्टर से परामर्श करना लाभकारी रहेगा।',
    'your report shows several normal results, including healthy blood pressure, normal electrolyte balance, and a healthy weight. however, there are a few important findings that require attention from your doctor. most notably, your d-dimer level is elevated, your heart rate (pulse) is lower than usual, and your red blood counts (oxygen-carrying blood protein (hemoglobin) and hematocrit) dropped significantly over a short four-day period in 2006. these findings warrant a careful review by your physician to identify the underlying cause.': 'आपकी रिपोर्ट में सामान्य रक्तचाप, इलेक्ट्रोलाइट संतुलन और स्वस्थ वजन सहित कई सामान्य परिणाम दिखाई देते हैं। हालांकि, कुछ महत्वपूर्ण निष्कर्ष हैं जिन पर डॉक्टर के ध्यान की आवश्यकता है। मुख्य रूप से, आपका डी-डाइमर स्तर बढ़ा हुआ है, हृदय गति सामान्य से धीमी है, और लाल रक्त कोशिकाएं (हीमोग्लोबिन और हेमटोक्रिट) कम हुई हैं। इन निष्कर्षों की पूरी जांच के लिए चिकित्सक से परामर्श की आवश्यकता है।',
    'the rapid decline in hemoglobin and hematocrit over 4 days in 2006 suggests acute blood loss or dilution that requires doctor review.': 'हीमोग्लोबिन और हेमटोक्रिट में तेजी से गिरावट तीव्र रक्त की कमी का संकेत देती है जिसके लिए तुरंत डॉक्टर की समीक्षा आवश्यक है।',
    'elevated d-dimer requires clinical assessment to rule out deep vein thrombosis or pulmonary embolism.': 'डी-डाइमर का बढ़ा हुआ स्तर डीप वेन थ्रोम्बोसिस या पल्मोनरी एम्बोलिज्म को खारिज करने के लिए क्लिनिकल जांच की आवश्यकता दर्शाता है।',
    'there is moderate plaque and tartar buildup on your teeth. this is caused by food particles and bacteria that have not been brushed away.': 'आपके दांतों पर मध्यम मात्रा में मैल और प्लाक जमा हो गया है। यह भोजन के कणों और बैक्टीरिया के कारण होता है जिन्हें ब्रश से ठीक से साफ नहीं किया गया है।',
    'your blood has less hemoglobin than normal. hemoglobin is the protein in red blood cells that carries oxygen to your body. low levels can make you feel tired because less oxygen is carried to your organs.': 'आपके रक्त में हीमोग्लोबिन सामान्य से कम है। हीमोग्लोबिन लाल रक्त कोशिकाओं में मौजूद प्रोटीन है जो पूरे शरीर में ऑक्सीजन पहुंचाता है। कम स्तर के कारण थकान और कमजोरी महसूस हो सकती है।',
    'your cholesterol level is higher than normal. cholesterol is a fat-like substance in your blood, and high levels can narrow blood vessels, increasing cardiac risks.': 'आपका कोलेस्ट्रॉल स्तर सामान्य से अधिक है। कोलेस्ट्रॉल रक्त में वसा जैसा पदार्थ होता है, और इसका उच्च स्तर रक्त वाहिकाओं को संकरा कर सकता है, जिससे हृदय संबंधी जोखिम बढ़ जाते हैं।',
    'd-dimer is a small protein piece made when a blood clot dissolves in the body. when levels are higher than usual, it can suggest the body is breaking down clots or experiencing inflammation.': 'डी-डाइमर एक छोटा प्रोटीन टुकड़ा होता है जो शरीर में रक्त का थक्का घुलने पर बनता है। जब इसका स्तर सामान्य से अधिक होता है, तो यह दर्शाता है कि शरीर में थक्के घुल रहे हैं या सूजन हो सकती है।',

    // Recommendations
    'brush twice daily': 'दिन में दो बार ब्रश करें',
    'floss daily': 'रोजाना फ्लॉस करें',
    'use an antiseptic mouthwash': 'एंटीसेप्टिक माउथवॉश का उपयोग करें',
    'a professional dental cleaning is required to remove tartar.': 'टार्टार और मैल हटाने के लिए दंत चिकित्सक द्वारा सफाई की आवश्यकता है।',
    'stay physically active': 'शारीरिक रूप से सक्रिय रहें',
    'drink plenty of water': 'भरपूर पानी पिएं',
    'get regular sleep': 'नियमित और पर्याप्त नींद लें',
    'maintain good hydration throughout the day': 'दिन भर शरीर में पानी की कमी न होने दें',
    'avoid excessive salt or sugar': 'अत्यधिक नमक या चीनी के सेवन से बचें',
    'avoid sitting still for prolonged periods': 'लंबे समय तक लगातार बैठने से बचें',
    'take short walking breaks': 'काम के बीच छोटे टहलने के ब्रेक लें',
    'wear compression socks if advised by your doctor': 'डॉक्टर की सलाह पर कम्प्रेशन मोज़े पहनें',
    'engage in regular light exercise like walking': 'नियमित हल्का व्यायाम जैसे टहलना जारी रखें',
    'limit sodium intake': 'सोडियम (नमक) का सेवन सीमित रखें',
    'practice relaxation exercises': 'तनाव कम करने के लिए विश्राम व्यायाम करें',
    'change positions slowly when standing up': 'खड़े होते समय धीरे-धीरे उठें',
    'avoid intense heat or dehydration': 'अत्यधिक गर्मी और डिहाइड्रेशन से बचें',
    'track your pulse daily if requested by your doctor': 'डॉक्टर के निर्देशानुसार रोजाना नाड़ी (पल्स) जांचें',
    'maintain a balanced diet rich in iron and vitamin c': 'आयरन और विटामिन सी से भरपूर संतुलित आहार लें',
    'drink adequate water daily': 'रोजाना पर्याप्त मात्रा में पानी पिएं',
    'avoid intense physical exertion until cleared by your doctor': 'डॉक्टर की अनुमति मिलने तक भारी शारीरिक श्रम से बचें',
    'allow extra time for rest and recovery': 'आराम और स्वास्थ्य लाभ के लिए अतिरिक्त समय दें',
    'ensure adequate daily rest': 'दैनिक पर्याप्त आराम सुनिश्चित करें',
    'move carefully when rising from a chair or bed': 'कुर्सी या बिस्तर से उठते समय सावधानी बरतें',
    'maintain regular physical activity like walking or swimming': 'टहलने या तैरने जैसी नियमित शारीरिक गतिविधि बनाए रखें',
    'eat well-portioned, balanced meals': 'संतुलित और उचित मात्रा में भोजन करें',
    'eat iron-rich foods': 'आयरन से भरपूर खाद्य पदार्थ खाएं',
    'regular aerobic exercise': 'नियमित एरोबिक व्यायाम करें',
    'avoid fried foods': 'तले-भुने खाद्य पदार्थों से बचें',
    'stop smoking': 'धूम्रपान बंद करें',
    'consult your physician': 'अपने चिकित्सक से परामर्श करें',
    'consult primary care physician.': 'प्राथमिक देखभाल चिकित्सक से परामर्श करें।',
    'follow up in 2 weeks': '२ सप्ताह में पुनः परामर्श लें',
    'continue balanced diet, moderate exercise, and annual health check ups.': 'संतुलित आहार, मध्यम व्यायाम और वार्षिक स्वास्थ्य जांच जारी रखें।'
  },
  Gujarati: {
    // Health status & risk
    'fair': 'સાધારણ',
    'good': 'સારું',
    'needs attention': 'ધ્યાન આપવાની જરૂર છે',
    'normal': 'સામાન્ય',
    'critical': 'ગંભીર',
    'emergency': 'ઇમરજન્સી',
    'low': 'ઓછું',
    'medium': 'મધ્યમ',
    'high': 'ઉચ્ચ',

    // Test values & statuses
    'moderate': 'મધ્યમ',
    'mild': 'હળવું',
    'severe': 'ગંભીર',
    'none': 'લાગુ નથી',
    'not available': 'ઉપલબ્ધ નથી',
    'n/a': 'લાગુ નથી',
    'elevated': 'વધેલું',
    'decreased': 'ઘટેલું',

    // Test Names
    'plaque and tartar buildup': 'દાંત પર પ્લાક અને ટાર્ટારનો ભરાવો',
    'hemoglobin': 'હિમોગ્લોબિન',
    'cholesterol': 'કોલેસ્ટ્રોલ',
    'd-dimer': 'ડી-ડાઇમર (D-dimer)',
    'blood pressure': 'બ્લડ પ્રેશર (લોહીનું દબાણ)',
    'heart rate': 'હૃદયના ધબકારા',
    'cbc': 'સીબીસી (રક્ત પરીક્ષણ)',
    'electrolyte panel': 'ઇલેક્ટ્રોલાઇટ પેનલ',

    // Sentences & Summaries
    'no immediate emergency findings detected based only on this report.': 'આ રિપોર્ટના આધારે કોઈ તાત્કાલિક ઇમરજન્સી કે ગંભીર સ્થિતિ જોવા મળી નથી.',
    'no immediate emergency findings detected': 'કોઈ તાત્કાલિક કટોકટી જોવા મળી નથી',
    'no critical alerts detected.': 'કોઈ મહત્વપૂર્ણ ચેતવણીઓ મળી નથી.',
    'no critical alerts detected': 'કોઈ મહત્વપૂર્ણ ચેતવણીઓ મળી નથી',
    'your dental report shows moderate plaque buildup and minor irritation. overall health is fair.': 'તમારા ડેન્ટલ રિપોર્ટમાં દાંત પર મધ્યમ પ્લાક અને હળવો સોજો જોવા મળે છે. તમારું એકંદર આરોગ્ય સાધારણ છે.',
    'most of your report is stable. however, your hemoglobin is low and cholesterol is high. following a balanced diet and consulting a doctor can help.': 'તમારો મોટાભાગનો રિપોર્ટ સામાન્ય છે. જોકે તમારું હિમોગ્લોબિન ઓછું છે અને કોલેસ્ટ્રોલ વધારે છે. સંતુલિત આહાર અને ડૉક્ટરની સલાહ લેવી હિતાવહ છે.',
    'your report shows several normal results, including healthy blood pressure, normal electrolyte balance, and a healthy weight. however, there are a few important findings that require attention from your doctor. most notably, your d-dimer level is elevated, your heart rate (pulse) is lower than usual, and your red blood counts (oxygen-carrying blood protein (hemoglobin) and hematocrit) dropped significantly over a short four-day period in 2006. these findings warrant a careful review by your physician to identify the underlying cause.': 'તમારા રિપોર્ટમાં બ્લડ પ્રેશર અને ઇલેક્ટ્રોલાઇટ સહિત ઘણા પરિણામો સામાન્ય છે. પરંતુ કેટલીક બાબતો પર ડૉક્ટરે ધ્યાન આપવાની જરૂર છે. ખાસ કરીને ડી-ડાઇમર વધારે છે, હૃદયના ધબકારા ઓછા છે અને હિમોગ્લોબિનમાં ઘટાડો થયો છે. આ કારણોસર તમારા તબીબ સાથે વિગતવાર ચર્ચા કરવી જરૂરી છે.',
    'the rapid decline in hemoglobin and hematocrit over 4 days in 2006 suggests acute blood loss or dilution that requires doctor review.': 'હિમોગ્લોબિન અને હિમેટોક્રિટમાં ઝડપી ઘટાડો લોહીની તીવ્ર ખોટ દર્શાવે છે જેના માટે તાત્કાલિક ડૉક્ટરની સલાહ જરૂરી છે.',
    'elevated d-dimer requires clinical assessment to rule out deep vein thrombosis or pulmonary embolism.': 'ડી-ડાઇમરનું ઊંચું પ્રમાણ ડીપ વેઇન થ્રોમ્બોસિસ અથવા પલ્મોનરી એમ્બોલિઝમને નકારવા માટે તબીબી તપાસ જરૂરી બનાવે છે.',
    'there is moderate plaque and tartar buildup on your teeth. this is caused by food particles and bacteria that have not been brushed away.': 'તમારા દાંત પર મધ્યમ પ્રમાણમાં પ્લાક અને ટાર્ટાર જામી ગયા છે. આ ખોરાકના કણો અને બેક્ટેરિયાને કારણે થાય છે જે બ્રશથી સાફ કરવામાં આવ્યા નથી.',
    'your blood has less hemoglobin than normal. hemoglobin is the protein in red blood cells that carries oxygen to your body. low levels can make you feel tired because less oxygen is carried to your organs.': 'તમારા લોહીમાં હિમોગ્લોબિન સામાન્ય કરતાં ઓછું છે. હિમોગ્લોબિન એ લાલ રક્તકણોમાં રહેલું પ્રોટીન છે જે તમારા શરીરમાં ઓક્સિજન વહન કરે છે. નીચું સ્તર તમને થાકનો અનુભવ કરાવી શકે છે.',
    'your cholesterol level is higher than normal. cholesterol is a fat-like substance in your blood, and high levels can narrow blood vessels, increasing cardiac risks.': 'તમારું કોલેસ્ટ્રોલનું સ્તર સામાન્ય કરતાં વધુ છે. કોલેસ્ટ્રોલ એ લોહીમાં ચરબી જેવો પદાર્થ છે, અને ઉચ્ચ સ્તર રક્તવાહિનીઓને સાંકડી કરી શકે છે.',
    'd-dimer is a small protein piece made when a blood clot dissolves in the body. when levels are higher than usual, it can suggest the body is breaking down clots or experiencing inflammation.': 'ડી-ડાઇમર એ પ્રોટીનનો એક નાનો ટુકડો છે જે શરીરમાં લોહી ગંઠાઈ ગયેલું ઓગળે ત્યારે બને છે. જ્યારે આ સ્તર સામાન્ય કરતાં વધારે હોય, ત્યારે તે દર્શાવે છે કે શરીર લોહીના ગંઠા ઓગાળી રહ્યું છે.',

    // Recommendations
    'brush twice daily': 'દિવસમાં બે વાર બ્રશ કરો',
    'floss daily': 'રોજ ફ્લોસ કરો',
    'use an antiseptic mouthwash': 'એન્ટિસેપ્ટિક માઉથવોશનો ઉપયોગ કરો',
    'a professional dental cleaning is required to remove tartar.': 'દાંત પરથી ટાર્ટાર અને મેલ દૂર કરવા માટે ડેન્ટિસ્ટ પાસે સફાઈ કરાવવી જરૂરી છે.',
    'stay physically active': 'શારીરિક રીતે સક્રિય રહો',
    'drink plenty of water': 'પુષ્કળ પાણી પીવો',
    'get regular sleep': 'નિયમિત અને પૂરતી ઊંઘ લો',
    'maintain good hydration throughout the day': 'દિવસ દરમિયાન પૂરતું પાણી પીવો',
    'avoid excessive salt or sugar': 'વધુ પડતું મીઠું કે ખાંડ ટાળો',
    'avoid sitting still for prolonged periods': 'લાંબા સમય સુધી એક જગ્યાએ બેસી રહેવાનું ટાળો',
    'take short walking breaks': 'કામની વચ્ચે થોડું ચાલવાનું રાખો',
    'wear compression socks if advised by your doctor': 'ડૉક્ટરની સલાહ મુજબ કમ્પ્રેશન મોજા પહેરો',
    'engage in regular light exercise like walking': 'રોજ હળવી કસરત કે ચાલવાનું રાખો',
    'limit sodium intake': 'મીઠાનું પ્રમાણ મર્યાદિત રાખો',
    'practice relaxation exercises': 'રિલેક્સેશન કસરતો કરો',
    'change positions slowly when standing up': 'ઊભા થતી વખતે ધીમેથી ઊઠો',
    'avoid intense heat or dehydration': 'વધુ પડતી ગરમી અને ડિહાઇડ્રેશનથી બચો',
    'track your pulse daily if requested by your doctor': 'ડૉક્ટરના કહ્યા મુજબ દરરોજ પલ્સ તપાસો',
    'maintain a balanced diet rich in iron and vitamin c': 'આયર્ન અને વિટામિન સી યુક્ત સંતુલિત આહાર લો',
    'drink adequate water daily': 'દરરોજ પૂરતું પાણી પીવો',
    'avoid intense physical exertion until cleared by your doctor': 'ડૉક્ટર તપાસ ન કરે ત્યાં સુધી ભારે શ્રમ ટાળો',
    'allow extra time for rest and recovery': 'આરામ અને સ્વાસ્થ્ય સુધારણા માટે પૂરતો સમય આપો',
    'ensure adequate daily rest': 'દરરોજ પૂરતો આરામ સુનિશ્ચિત કરો',
    'move carefully when rising from a chair or bed': 'ખુરશી કે પલંગ પરથી ઊભા થતી વખતે સાવચેત રહો',
    'maintain regular physical activity like walking or swimming': 'ચાલવા કે તરવા જેવી નિયમિત શારીરિક પ્રવૃત્તિ જાળવો',
    'eat well-portioned, balanced meals': 'પ્રમાણસર અને પૌષ્ટિક આહાર લો',
    'eat iron-rich foods': 'આયર્ન યુક્ત ખોરાક ખાઓ',
    'regular aerobic exercise': 'નિયમિત કસરત કરો',
    'avoid fried foods': 'તળેલી વસ્તુઓ ટાળો',
    'stop smoking': 'ધૂમ્રપાન બંધ કરો',
    'consult your physician': 'તમારા તબીબની સલાહ લો',
    'consult primary care physician.': 'તમારા પ્રાથમિક તબીબની સલાહ લો.',
    'follow up in 2 weeks': '૨ અઠવાડિયામાં ફરી તપાસ કરાવો',
    'continue balanced diet, moderate exercise, and annual health check ups.': 'સંતુલિત આહાર, મધ્યમ કસરત અને વાર્ષિક સ્વાસ્થ્ય તપાસ ચાલુ રાખો.'
  }
};

const localizeText = (text, lang) => {
  if (!text || typeof text !== 'string') return text;
  if (!lang || lang === 'English') return text;
  const dict = CLINICAL_TRANSLATIONS[lang];
  if (!dict) return text;
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  if (dict[lower]) return dict[lower];
  const cleanLower = lower.replace(/[.,:;!?]+$/g, '').trim();
  if (dict[cleanLower]) return dict[cleanLower];
  return text;
};

const translateReportLocally = (data, lang) => {
  if (!data || !lang || lang === 'English') return data;
  const t = (txt) => localizeText(txt, lang);
  const tArr = (arr) => Array.isArray(arr) ? arr.map(item => t(item)) : arr;

  const translated = {
    ...data,
    summary: t(data.summary),
    recommendations: typeof data.recommendations === 'string'
      ? data.recommendations.split(/\n+/).map(r => t(r)).join('\n')
      : tArr(data.recommendations),
    criticalAlerts: tArr(data.criticalAlerts),
    doctorNotes: tArr(data.doctorNotes),
    cardAnalysis: data.cardAnalysis ? {
      ...data.cardAnalysis,
      overall_summary: data.cardAnalysis.overall_summary ? {
        ...data.cardAnalysis.overall_summary,
        health_status: t(data.cardAnalysis.overall_summary.health_status),
        overall_risk: t(data.cardAnalysis.overall_summary.overall_risk),
        summary: t(data.cardAnalysis.overall_summary.summary)
      } : data.cardAnalysis.overall_summary,
      tests: Array.isArray(data.cardAnalysis.tests) ? data.cardAnalysis.tests.map(test => ({
        ...test,
        test_name: t(test.test_name),
        value: t(test.value),
        reference_range: t(test.reference_range),
        status: t(test.status),
        severity: t(test.severity),
        simple_explanation: t(test.simple_explanation),
        lifestyle_changes: tArr(test.lifestyle_changes),
        possible_causes: tArr(test.possible_causes),
        common_symptoms: tArr(test.common_symptoms),
        recommended_foods: tArr(test.recommended_foods),
        common_treatments: t(test.common_treatments)
      })) : data.cardAnalysis.tests,
      critical_alerts: tArr(data.cardAnalysis.critical_alerts)
    } : data.cardAnalysis
  };
  return translated;
};

const renderRecommendationsList = (rec, lang) => {
  if (!rec) return null;
  let items = [];
  if (Array.isArray(rec)) {
    items = rec;
  } else if (typeof rec === 'string') {
    if (rec.includes('\n')) {
      items = rec.split(/\n+/).map(s => s.trim()).filter(Boolean);
    } else {
      // Split on punctuation or capital word patterns
      items = rec.split(/(?<=[.!?।])\s+/).map(s => s.trim()).filter(Boolean);
      if (items.length <= 1) {
        items = rec.split(/(?=[A-Z][a-z]+(?:\s+[a-z]+)*\s+(?:twice|daily|regularly|plenty|every|avoid|maintain|take|wear|engage|limit|practice|change|track|allow|ensure|move|eat))/g)
          .map(s => s.trim())
          .filter(Boolean);
      }
    }
  }

  if (items.length === 0) items = [rec];

  return (
    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '15px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {items.map((r, i) => (
        <li key={i} style={{ lineHeight: 1.6 }}>{localizeText(r, lang)}</li>
      ))}
    </ul>
  );
};

const LoadingChecklist = ({ progress }) => {
  const steps = [
    { label: 'Securely uploading document', threshold: 15 },
    { label: 'Running medical OCR extraction', threshold: 40 },
    { label: 'Structuring biomarker data', threshold: 65 },
    { label: 'Analyzing clinical references', threshold: 85 },
    { label: 'Finalizing patient summary', threshold: 95 }
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, background: 'var(--bg-card)', backdropFilter: 'blur(8px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
      <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <Sparkles size={24} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>Analyzing Report</h3>
        </div>
        {steps.map((step, idx) => {
          const isDone = progress >= step.threshold;
          const isActive = !isDone && (idx === 0 || progress >= steps[idx - 1].threshold);
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', opacity: isDone || isActive ? 1 : 0.4, transition: 'opacity 0.3s' }}>
              {isDone ? <CheckCircle2 size={18} style={{ color: 'var(--success)' }} /> : isActive ? <Loader2 size={18} className="spin" style={{ color: 'var(--primary)' }} /> : <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: '2px solid var(--text-muted)' }} />}
              <span style={{ fontSize: '14px', fontWeight: isActive ? '600' : '500', color: isDone ? 'var(--text-secondary)' : isActive ? 'var(--primary)' : 'var(--text-muted)' }}>{step.label}</span>
            </div>
          );
        })}
        <div style={{ width: '100%', height: '6px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: '3px', marginTop: '16px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg, var(--primary), var(--info))', transition: 'width 0.4s ease' }} />
        </div>
      </div>
    </div>
  );
};

const ReportPage = () => {
  const { language, setLanguage, t } = useApp();
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzeProgress, setAnalyzeProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [activeTab, setActiveTab] = useState('overview');
  const [isDragging, setIsDragging] = useState(false);
  const [translatingReport, setTranslatingReport] = useState(false);
  const fileInputRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const abortControllerRef = useRef(null);
  const completionTimeoutRef = useRef(null);
  const rawReportRef = useRef(null);

  // Keep navigation menu in English — report language selection only affects report results
  useEffect(() => {
    if (language && language !== 'en') {
      setLanguage('en');
    }
  }, []);

  const handleReportLanguageChange = async (targetLang) => {
    setSelectedLanguage(targetLang);

    if (!result) return;
    const base = rawReportRef.current || result;
    if (targetLang === 'English') {
      if (rawReportRef.current) setResult(rawReportRef.current);
      return;
    }

    // Immediately translate locally so user gets instant 100% natural translation
    const localTranslated = translateReportLocally(base, targetLang);
    setResult(localTranslated);

    setTranslatingReport(true);
    try {
      const res = await api.translateReport(base, targetLang);
      if (res && res.success && res.data) {
        const finalized = translateReportLocally(res.data, targetLang);
        setResult(finalized);
      }
    } catch (err) {
      console.warn('[ReportPage] Translation error:', err.message);
    } finally {
      setTranslatingReport(false);
    }
  };

  // Clean up timers and in-flight requests on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (completionTimeoutRef.current) clearTimeout(completionTimeoutRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  const processReportFile = (file) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImage = file.type ? file.type.startsWith('image/') : /\.(jpe?g|png|webp|gif|bmp|tiff?)$/i.test(file.name);
    
    if (!isPdf && !isImage) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return setError('Please upload or drop a valid PDF or image file (PDF, JPEG, PNG, WEBP).');
    }

    const MAX_SIZE_BYTES = api.uploadLimitMB * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return setError('File size exceeds the ' + api.uploadLimitMB + ' MB limit. Please select a smaller document.');
    }
    
    setError('');
    setSelectedFile(file);
    if (isImage) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (file) {
      processReportFile(file);
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.dataTransfer.dropEffect = 'copy';
    } catch (_) {}
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget && e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (loading) return;

    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      processReportFile(file);
    }
  };

  const cancelAnalysis = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (completionTimeoutRef.current) {
      clearTimeout(completionTimeoutRef.current);
      completionTimeoutRef.current = null;
    }
    setLoading(false);
    setAnalyzeProgress(0);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return setError('Please upload a PDF or image medical report first.');
    
    // Cancel any existing run cleanly before starting
    cancelAnalysis();
    setError('');
    setLoading(true);
    setAnalyzeProgress(15);

    const formData = new FormData();
    formData.append('file', selectedFile);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    let progress = 15;
    progressIntervalRef.current = setInterval(() => {
      progress += Math.floor(Math.random() * 15) + 5;
      if (progress > 95) progress = 95;
      setAnalyzeProgress(progress);
    }, 800);

    try {
      const res = await api.analyzeReport(formData, { signal: abortController.signal });
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      setAnalyzeProgress(100);

      completionTimeoutRef.current = setTimeout(async () => {
        if (res.success) {
          rawReportRef.current = res.data;
          let reportData = res.data;
          if (selectedLanguage && selectedLanguage !== 'English') {
            reportData = translateReportLocally(res.data, selectedLanguage);
            try {
              const transRes = await api.translateReport(res.data, selectedLanguage);
              if (transRes && transRes.success && transRes.data) {
                reportData = translateReportLocally(transRes.data, selectedLanguage);
              }
            } catch (tErr) {
              console.warn('[ReportPage] Auto-translate on analyze error:', tErr.message);
            }
          }
          setResult(reportData);
          setActiveTab('overview');
        } else {
          setError(res.error || 'Failed to analyze report file.');
        }
        setLoading(false);
        setAnalyzeProgress(0);
        abortControllerRef.current = null;
      }, 500);
    } catch (err) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      setLoading(false);
      setAnalyzeProgress(0);
      abortControllerRef.current = null;
      if (err.name === 'AbortError' || err.message?.includes('cancelled')) {
        setError('Analysis cancelled.');
      } else {
        setError(err.message || 'Failed to analyze report file.');
      }
    }
  };

  const handleReset = () => {
    cancelAnalysis();
    rawReportRef.current = null;
    setSelectedFile(null);
    setImagePreview(null);
    setResult(null);
    setError('');
    setActiveTab('overview');
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('normal')) return 'badge-success';
    if (s.includes('low')) return 'badge-info';
    if (s.includes('high')) return 'badge-warning';
    if (s.includes('critical')) return 'badge-danger';
    return 'badge-normal';
  };

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span className="badge badge-primary"><FileSpreadsheet size={12} style={{marginRight:'4px'}}/> Clinical Document Engine</span>
        </div>
        <h1 className="page-title">Report Analyzer</h1>
        <p className="body-text" style={{ marginTop: '8px', maxWidth: '800px', fontSize: '16px' }}>
          Upload lab results, blood work, or clinical panels. Our system extracts unstructured data and transforms it into an organized, patient-friendly dashboard.
        </p>
      </div>

      <div className="dashboard-grid fade-in" style={{ alignItems: 'start' }}>
        
        {/* LEFT COLUMN: UPLOAD & METADATA */}
        <div className="col-4" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: 'rgba(139, 92, 246, 0.1)', color: 'var(--primary)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Upload size={18} />
                </div>
                <h3 className="card-heading">Document Source</h3>
              </div>
              {result && <button onClick={handleReset} className="btn btn-secondary" style={{ padding: '6px 12px', minHeight: '32px', fontSize: '12px' }}>Reset</button>}
            </div>

            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,image/*" style={{ display: 'none' }} />

            <div style={{ padding: '24px' }}>
              <div
                className={`scanner-container ${loading ? 'active' : ''} ${isDragging ? 'drag-over' : ''}`}
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{
                  minHeight: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
                  borderRadius: '16px',
                  background: isDragging ? 'rgba(139, 92, 246, 0.12)' : (imagePreview ? '#000' : 'rgba(255,255,255,0.02)'),
                  border: isDragging ? '2px dashed var(--primary)' : (imagePreview ? 'none' : '2px dashed rgba(255,255,255,0.1)'),
                  marginBottom: '20px', transition: 'all 0.2s ease',
                  boxShadow: isDragging ? '0 0 24px rgba(139, 92, 246, 0.35)' : 'none'
                }}
              >
                {isDragging && (
                  <div style={{
                    position: 'absolute', inset: 0, zIndex: 15,
                    background: 'rgba(11, 13, 28, 0.88)', backdropFilter: 'blur(6px)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    pointerEvents: 'none', gap: '8px'
                  }}>
                    <div style={{
                      width: '56px', height: '56px', borderRadius: '50%',
                      background: 'rgba(139, 92, 246, 0.25)', border: '2px solid var(--primary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <Upload size={28} style={{ color: 'var(--primary)' }} />
                    </div>
                    <h4 style={{ color: 'var(--text-primary)', fontWeight: '700', fontSize: '16px' }}>
                      Drop Medical Report Here
                    </h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                      Release to load PDF or diagnostic report image
                    </p>
                  </div>
                )}
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain', opacity: loading ? 0.3 : 1 }} />
                ) : selectedFile ? (
                  <div style={{ textAlign: 'center' }}>
                    <FileText size={48} style={{ color: 'var(--primary)', margin: '0 auto 16px' }} />
                    <p style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{selectedFile.name}</p>
                  </div>
                ) : (
                  <div onClick={() => fileInputRef.current.click()} style={{ textAlign: 'center', padding: '24px', cursor: 'pointer' }}>
                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(139, 92, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                      <FileSpreadsheet size={32} style={{ color: 'var(--primary)' }} />
                    </div>
                    <h4 style={{ color: 'var(--text-primary)', fontWeight: '700', fontSize: '16px', marginBottom: '8px' }}>Upload Lab Report</h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', maxWidth: '200px', margin: '0 auto' }}>PDFs or clear images of blood work and clinical panels.</p>
                  </div>
                )}
                {loading && <LoadingChecklist progress={analyzeProgress} />}
              </div>

              {!result && (
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button onClick={() => fileInputRef.current.click()} className="btn btn-secondary" style={{ flex: 1 }} disabled={loading}>Browse</button>
                  {selectedFile && <button onClick={handleAnalyze} className="btn btn-primary" style={{ flex: 2 }} disabled={loading}>Analyze Report</button>}
                </div>
              )}
              {error && <div className="alert alert-danger" style={{ marginTop: '16px', fontSize: '13px' }}><AlertTriangle size={16} /> {error}</div>}
            </div>
          </div>

          {(() => {
            const pInfo = result?.cardAnalysis?.patient_information;
            const rInfo = result?.cardAnalysis?.report_information;
            if (!pInfo) return null;

            const hasVal = (v) =>
              typeof v === 'string' &&
              v.trim() !== '' &&
              !/^(not available|n\/a|unknown|none|null|undefined|-|—)$/i.test(v.trim());

            const pName = hasVal(pInfo.patient_name) ? pInfo.patient_name.trim() : null;
            const pAge = hasVal(pInfo.age) ? pInfo.age.trim() : null;
            const pGender = hasVal(pInfo.gender) ? localizeText(pInfo.gender.trim(), selectedLanguage) : null;
            const pDate = hasVal(rInfo?.report_date) ? rInfo.report_date.trim() : null;
            const pDoctor = hasVal(rInfo?.doctor_name) ? rInfo.doctor_name.trim() : null;

            const rows = [
              pName && { label: UI_STRINGS[selectedLanguage].name, value: pName },
              (pAge || pGender) && {
                label: UI_STRINGS[selectedLanguage].ageGender,
                value: [pAge, pGender].filter(Boolean).join(' / '),
              },
              pDate && { label: UI_STRINGS[selectedLanguage].date, value: pDate },
              pDoctor && { label: UI_STRINGS[selectedLanguage].physician, value: pDoctor, alignRight: true },
            ].filter(Boolean);

            if (rows.length === 0) return null;

            return (
              <div className="card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <User size={20} style={{ color: 'var(--info)' }} />
                  <h3 className="card-heading">{UI_STRINGS[selectedLanguage].patientDetails}</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {rows.map((row, idx) => (
                    <div
                      key={row.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '12px',
                        paddingBottom: idx < rows.length - 1 ? '12px' : 0,
                        borderBottom: idx < rows.length - 1 ? '1px solid var(--border-color)' : 'none',
                      }}
                    >
                      <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>{row.label}</span>
                      <span
                        style={{
                          color: 'var(--text-primary)',
                          fontWeight: '600',
                          fontSize: '14px',
                          textAlign: 'right',
                          maxWidth: row.alignRight ? '160px' : '60%',
                        }}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* RIGHT COLUMN: ANALYSIS RESULTS */}
        <div className="col-8">
          <div className="card" style={{ height: '100%', padding: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid var(--border-color)', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--success)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Activity size={18} />
                </div>
                <h3 className="card-heading">Clinical Findings</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {/* Language selector — always visible, like Medicine Scanner globe pill */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: '20px', padding: '4px 12px 4px 10px' }}>
                  <Globe size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                  <select
                    id="report-language-select"
                    aria-label="Select report display language"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--text-primary)',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor: 'pointer',
                      padding: '0',
                      minWidth: '110px',
                      appearance: 'auto'
                    }}
                    value={selectedLanguage}
                    onChange={(e) => handleReportLanguageChange(e.target.value)}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">हिन्दी (Hindi)</option>
                    <option value="Gujarati">ગુજરાતી (Gujarati)</option>
                  </select>
                  {translatingReport && <Loader2 size={14} className="spin" style={{ color: 'var(--primary)', flexShrink: 0 }} />}
                </div>
                {result && <span className="badge badge-success"><CheckCircle2 size={14} style={{marginRight:'6px'}}/> Extracted</span>}
              </div>
            </div>

            {!result ? (
              <div className="empty-state" style={{ flex: 1, margin: '24px', border: '2px dashed var(--border-color)' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--bg-input)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
                  <FileSpreadsheet size={40} className="empty-state-icon" style={{ margin: 0 }} />
                </div>
                <h4 className="empty-state-title" style={{ fontSize: '18px' }}>Awaiting Document</h4>
                <p className="empty-state-text" style={{ fontSize: '15px', lineHeight: 1.6 }}>Upload a lab report to automatically extract structured clinical data and health summaries.</p>
              </div>
            ) : (
              <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                
                {/* Tabs */}
                <div className="tab-nav-scroll" style={{ margin: '0 24px', paddingBottom: '0', borderBottom: '2px solid var(--border-color)' }}>
                  <button onClick={() => setActiveTab('overview')} className={activeTab === 'overview' ? 'active' : ''} style={{ padding: '16px', fontSize: '15px' }}>{UI_STRINGS[selectedLanguage].overview}</button>
                  <button onClick={() => setActiveTab('lab')} className={activeTab === 'lab' ? 'active' : ''} style={{ padding: '16px', fontSize: '15px' }}>{UI_STRINGS[selectedLanguage].labResults}</button>
                  <button onClick={() => setActiveTab('notes')} className={activeTab === 'notes' ? 'active' : ''} style={{ padding: '16px', fontSize: '15px' }}>{UI_STRINGS[selectedLanguage].clinicalNotes}</button>
                </div>

                <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
                  {activeTab === 'overview' && (
                    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                      {/* Health Score Banner */}
                      {result.cardAnalysis?.overall_summary && (
                        <div style={{ padding: '24px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), transparent)', borderRadius: '16px', border: '1px solid rgba(16, 185, 129, 0.25)', display: 'flex', alignItems: 'center', gap: '24px' }}>
                          <div style={{ position: 'relative', width: '80px', height: '80px', flexShrink: 0 }}>
                            <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--border-color)" strokeWidth="3" />
                              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--success)" strokeWidth="3" strokeDasharray={`${result.cardAnalysis.overall_summary.health_score || 0}, 100`} />
                            </svg>
                            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: '800', color: 'var(--success)' }}>
                              {result.cardAnalysis.overall_summary.health_score || '--'}
                            </div>
                          </div>
                          <div>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{UI_STRINGS[selectedLanguage].healthStatus}</span>
                            <h3 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>
                              {localizeText(result.cardAnalysis.overall_summary.health_status, selectedLanguage) || 'Normal'}
                            </h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '4px' }}>
                              {UI_STRINGS[selectedLanguage].riskLevel}: <span style={{ fontWeight: '600' }}>{localizeText(result.cardAnalysis.overall_summary.overall_risk, selectedLanguage) || 'Low'}</span>
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Critical Alerts */}
                      {(() => {
                        const healthScore = Number(result.cardAnalysis?.overall_summary?.health_score ?? 0);
                        const isReassuringNoEmergency = (txt) =>
                          /no immediate emergency|no critical alerts/i.test(String(txt || ''));
                        const realAlerts = (result.criticalAlerts || []).filter(
                          (a) => a && !isReassuringNoEmergency(a)
                        );
                        const showHealthyNoEmergency =
                          realAlerts.length === 0 && healthScore >= 85 && healthScore <= 100;

                        if (realAlerts.length === 0 && !showHealthyNoEmergency) return null;

                        const alertsToShow =
                          realAlerts.length > 0
                            ? realAlerts
                            : ['No immediate emergency findings detected based only on this report.'];

                        return (
                          <div
                            className={`alert ${realAlerts.length > 0 ? 'alert-danger' : 'alert-success'}`}
                            style={{ padding: '20px' }}
                          >
                            <h4 className="alert-title" style={{ fontSize: '16px', marginBottom: '12px' }}>
                              <ShieldAlert size={18} /> {UI_STRINGS[selectedLanguage].criticalAlerts}
                            </h4>
                            <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {alertsToShow.map((alert, i) => (
                                <li key={i} style={{ fontSize: '15px', fontWeight: '600' }}>
                                  {localizeText(alert, selectedLanguage)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}

                      {/* Summary */}
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Sparkles size={18} style={{ color: 'var(--primary)' }} /> {UI_STRINGS[selectedLanguage].executiveSummary}
                        </h4>
                        <div style={{ padding: '20px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: 1.6 }}>
                            {localizeText(result.summary || (result.cardAnalysis?.overall_summary?.summary), selectedLanguage)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'lab' && (
                    <div className="fade-in">
                      {result.cardAnalysis?.tests && result.cardAnalysis.tests.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                          {result.cardAnalysis.tests.map((test, i) => {
                            const isAbnormal = test.status?.toLowerCase().includes('high') || test.status?.toLowerCase().includes('low') || test.status?.toLowerCase().includes('abnormal');
                            return (
                              <div key={i} style={{ padding: '20px', background: isAbnormal ? 'rgba(245, 158, 11, 0.05)' : 'var(--bg-elevated)', borderRadius: '12px', border: `1px solid ${isAbnormal ? 'rgba(245, 158, 11, 0.25)' : 'var(--border-color)'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                                <div>
                                  <h5 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                                    {localizeText(test.test_name, selectedLanguage)}
                                  </h5>
                                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                                    {UI_STRINGS[selectedLanguage].refLabel}: {localizeText(test.reference_range, selectedLanguage) || UI_STRINGS[selectedLanguage].none}
                                  </p>
                                </div>
                                <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '16px' }}>
                                  <div>
                                    <span style={{ fontSize: '20px', fontWeight: '800', color: isAbnormal ? 'var(--warning)' : 'var(--text-primary)' }}>
                                      {localizeText(test.value, selectedLanguage)}
                                    </span>
                                    {test.unit && !['not available', 'none', 'n/a', 'null', 'undefined', 'उपलब्ध नहीं', 'લાગુ નથી', 'અવેલેબલ નથી', ''].includes(test.unit.trim().toLowerCase()) && (
                                      <span style={{ fontSize: '14px', color: 'var(--text-muted)', marginLeft: '4px' }}>{test.unit}</span>
                                    )}
                                  </div>
                                  <span className={`badge ${getStatusBadge(test.status)}`} style={{ minWidth: '80px', justifyContent: 'center' }}>
                                    {localizeText(test.status, selectedLanguage)}
                                  </span>
                                </div>
                                {isAbnormal && test.simple_explanation && (
                                  <div style={{ width: '100%', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(245, 158, 11, 0.15)', fontSize: '14px', color: 'var(--text-secondary)' }}>
                                    <strong>{UI_STRINGS[selectedLanguage].aiInsight}:</strong> {localizeText(test.simple_explanation, selectedLanguage)}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : result.labResults && result.labResults.length > 0 ? (
                        <div className="table-responsive" style={{ background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                          <table style={{ minWidth: '500px', width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                                <th style={{ padding: '16px', fontWeight: '600', fontSize: '14px' }}>{UI_STRINGS[selectedLanguage].testColumn}</th>
                                <th style={{ padding: '16px', fontWeight: '600', fontSize: '14px' }}>{UI_STRINGS[selectedLanguage].valueColumn}</th>
                                <th style={{ padding: '16px', fontWeight: '600', fontSize: '14px' }}>{UI_STRINGS[selectedLanguage].refRangeColumn}</th>
                                <th style={{ padding: '16px', fontWeight: '600', fontSize: '14px' }}>{UI_STRINGS[selectedLanguage].statusColumn}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.labResults.map((item, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                  <td style={{ padding: '16px', fontWeight: '600', color: 'var(--text-primary)', fontSize: '14px' }}>{localizeText(item.test, selectedLanguage)}</td>
                                  <td style={{ padding: '16px', color: 'var(--text-primary)', fontSize: '14px' }}>
                                    {localizeText(item.value, selectedLanguage)} {item.unit && !['not available', 'none', 'n/a'].includes(item.unit.toLowerCase()) ? item.unit : ''}
                                  </td>
                                  <td style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '14px' }}>{localizeText(item.referenceRange, selectedLanguage)}</td>
                                  <td style={{ padding: '16px' }}><span className={`badge ${getStatusBadge(item.status)}`}>{localizeText(item.status, selectedLanguage)}</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="empty-state">
                          <AlertOctagon size={40} className="empty-state-icon" />
                          <p className="empty-state-text">No structured lab biomarkers detected in this document.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'notes' && (
                    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                      {result.recommendations && (
                        <div>
                          <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px' }}>{UI_STRINGS[selectedLanguage].recommendations}</h4>
                          <div style={{ padding: '20px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                            {renderRecommendationsList(result.recommendations, selectedLanguage)}
                          </div>
                        </div>
                      )}
                      
                      {result.doctorNotes && result.doctorNotes.length > 0 && (
                        <div>
                          <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px' }}>{UI_STRINGS[selectedLanguage].doctorNotes}</h4>
                          <div style={{ padding: '20px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '15px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {result.doctorNotes.map((n, i) => <li key={i}>{localizeText(n, selectedLanguage)}</li>)}
                            </ul>
                          </div>
                        </div>
                      )}

                      {(!result.recommendations || result.recommendations.length === 0) && (!result.doctorNotes || result.doctorNotes.length === 0) && (
                        <div className="empty-state">
                          <Info size={40} className="empty-state-icon" />
                          <p className="empty-state-text">No clinical notes or recommendations extracted.</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ marginTop: '32px' }}>
                    <MedicalDisclaimer lang={selectedLanguage} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  );
};

export default ReportPage;
