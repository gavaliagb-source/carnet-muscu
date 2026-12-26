# Prépare le projet iOS créé par « npx cap add ios » (lancé sur un Mac de GitHub) :
# modules natifs, Apple Santé, connexion avec Apple, GPS en arrière-plan, textes d'autorisation, icône, numéro de version.
# Usage : ruby ios-native/patch_ios.rb <numéro de build>
require 'xcodeproj'
require 'fileutils'

build = (ARGV[0] || '1').to_s
root = File.expand_path('..', __dir__)
app = File.join(root, 'ios/App/App')
proj_path = File.join(root, 'ios/App/App.xcodeproj')
abort "Projet introuvable : #{proj_path}" unless File.exist?(proj_path)

# 1. Fichiers Swift des modules natifs, ajoutés à la cible App
proj = Xcodeproj::Project.open(proj_path)
target = proj.targets.find { |t| t.name == 'App' } or abort 'Cible App introuvable'
group = proj.main_group.find_subpath('App', false) || proj.main_group
Dir[File.join(__dir__, 'plugins', '*.swift')].sort.each do |src|
  dst = File.join(app, File.basename(src))
  FileUtils.cp(src, dst)
  next if group.files.any? { |f| f.path == File.basename(src) }
  ref = group.new_reference(File.basename(src))
  target.add_file_references([ref])
end

# 2. Capacités : Apple Santé, connexion avec Apple, notifications (fichier .entitlements)
ent = File.join(app, 'App.entitlements')
File.write(ent, <<~XML)
  <?xml version="1.0" encoding="UTF-8"?>
  <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
  <plist version="1.0"><dict>
    <key>com.apple.developer.healthkit</key><true/>
    <key>com.apple.developer.healthkit.access</key><array/>
    <key>com.apple.developer.applesignin</key><array><string>Default</string></array>
#{ENV['FCM'] == '1' ? '    <key>aps-environment</key><string>production</string>' : ''}
  </dict></plist>
XML
group.new_reference('App.entitlements') unless group.files.any? { |f| f.path == 'App.entitlements' }
target.build_configurations.each do |c|
  s = c.build_settings
  s['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'app.runelift'
  s['CURRENT_PROJECT_VERSION'] = build
  s['MARKETING_VERSION'] = "1.#{build}"
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '16.0'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['SWIFT_VERSION'] ||= '5.0'
  s['ASSETCATALOG_COMPILER_APPICON_NAME'] = 'AppIcon'
end
# Capacités déclarées dans le projet (Xcode les montre ; la signature automatique les active sur l'identifiant de l'appli)
attrs = proj.root_object.attributes['TargetAttributes'] ||= {}
ta = attrs[target.uuid] ||= {}
ta['SystemCapabilities'] = {
  'com.apple.HealthKit' => { 'enabled' => '1' },
  'com.apple.SignInWithApple' => { 'enabled' => '1' },
  'com.apple.Push' => { 'enabled' => '1' },
  'com.apple.BackgroundModes' => { 'enabled' => '1' }
}
target.add_system_framework('HealthKit') rescue nil
# Déclaration de confidentialité exigée par Apple (UserDefaults pour Apple Santé, dates de fichiers pour le GPS gardé dans un fichier)
FileUtils.cp(File.join(__dir__, 'assets/PrivacyInfo.xcprivacy'), File.join(app, 'PrivacyInfo.xcprivacy'))
target.add_resources([group.new_reference('PrivacyInfo.xcprivacy')]) unless group.files.any? { |f| f.path == 'PrivacyInfo.xcprivacy' }
# Notifications push : fichier Firebase de l'appli iOS (seulement s'il a été mis en place par le flux de fabrication)
gsi = File.join(app, 'GoogleService-Info.plist')
if File.exist?(gsi) && group.files.none? { |f| f.path == 'GoogleService-Info.plist' }
  target.add_resources([group.new_reference('GoogleService-Info.plist')])
end
proj.save

# 3. Info.plist : fait par ios-native/patch_plist.py (lancé juste après ce script)

# 4. Le storyboard ouvre notre contrôleur (qui branche les modules)
sb = File.join(app, 'Base.lproj/Main.storyboard')
s = File.read(sb)
s = s.sub(/customClass="CAPBridgeViewController" customModule="Capacitor"/, 'customClass="RLViewController" customModule="App" customModuleProvider="target"')
abort 'Main.storyboard : contrôleur introuvable' unless s.include?('RLViewController')
File.write(sb, s)

# 5. Icône (1024 × 1024, sans transparence : exigence d'Apple)
icon_dir = File.join(app, 'Assets.xcassets/AppIcon.appiconset')
FileUtils.mkdir_p(icon_dir)
Dir[File.join(icon_dir, '*.png')].each { |f| File.delete(f) }
FileUtils.cp(File.join(__dir__, 'assets/AppIcon-1024.png'), File.join(icon_dir, 'AppIcon-1024.png'))
File.write(File.join(icon_dir, 'Contents.json'), '{"images":[{"filename":"AppIcon-1024.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}')

puts "Projet iOS prêt (build #{build})"
