#!/bin/bash

# Export MongoDB database to JSON format
echo "Exporting social_network database..."

# Create exports directory
mkdir -p mongodb_export

# Export users collection
mongoexport --db=social_network --collection=users --out=mongodb_export/users.json --jsonArray

# Export posts collection
mongoexport --db=social_network --collection=posts --out=mongodb_export/posts.json --jsonArray

# Export comments collection
mongoexport --db=social_network --collection=comments --out=mongodb_export/comments.json --jsonArray

echo "Export completed! Files saved in mongodb_export directory"
echo ""
echo "To import the database later, use:"
echo "mongoimport --db=social_network --collection=users --file=mongodb_export/users.json --jsonArray"
echo "mongoimport --db=social_network --collection=posts --file=mongodb_export/posts.json --jsonArray"
echo "mongoimport --db=social_network --collection=comments --file=mongodb_export/comments.json --jsonArray"